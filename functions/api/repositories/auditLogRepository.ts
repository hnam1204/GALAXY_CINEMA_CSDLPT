import { queryAll, queryFirst } from '../lib/db';

const SENSITIVE_KEY = /(password|token|secret|cookie|authorization|apikey)/i;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /(?<![\d+])(?:\+?84|0)(?:[\s.-]?\d){9}(?!\d)/g;

export interface AuditLogEntryInput {
  actorUserId: string; actorRole: 'ADMIN' | 'STAFF'; action: string; targetType: string; targetId: string;
  before?: unknown; after?: unknown; ip?: string | null; requestId?: string | null;
}
export interface AuditLogItem {
  id: string; actorUserId: string; actorRole: 'ADMIN' | 'STAFF'; action: string; targetType: string; targetId: string;
  beforeJson: string | null; afterJson: string | null; ipPrefix: string | null; requestId: string | null; createdAt: string;
}
export interface AuditLogListFilters {
  page: number; limit: number; action?: string; targetType?: string; actorRole?: 'ADMIN' | 'STAFF'; q?: string;
}

function expandIpv6(ip: string): string[] | null {
  const clean = ip.split('%')[0];
  const halves = clean.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  if (missing < 0 || (halves.length === 1 && left.length !== 8)) return null;
  const groups = [...left, ...Array.from({ length: missing }, () => '0'), ...right];
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16).toString(16));
}

export function maskIpPrefix(rawIp?: string | null): string | null {
  const ip = rawIp?.trim();
  if (!ip) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.some((n) => n < 0 || n > 255)) return null;
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (ip.includes(':')) {
    const groups = expandIpv6(ip);
    return groups ? `${groups[0]}:${groups[1]}:${groups[2]}::/48` : null;
  }
  return null;
}

export function sanitizeAuditValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null;
  if (depth > 5) return '[TRUNCATED]';
  if (typeof value === 'string') return value.replace(EMAIL_RE, '[REDACTED_EMAIL]').replace(PHONE_RE, '[REDACTED_PHONE]');
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitizeAuditValue(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY.test(key)) continue;
      out[key] = sanitizeAuditValue(val, depth + 1);
    }
    return out;
  }
  return value;
}

export function serializeAuditPayload(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return JSON.stringify(sanitizeAuditValue(value));
}

export function buildAuditLogStatement(db: D1Database, entry: AuditLogEntryInput): D1PreparedStatement {
  return db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, before_json, after_json, ip_prefix, request_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    crypto.randomUUID(), entry.actorUserId, entry.actorRole, entry.action, entry.targetType, entry.targetId,
    serializeAuditPayload(entry.before), serializeAuditPayload(entry.after), maskIpPrefix(entry.ip), entry.requestId ?? null,
  );
}

export function buildConditionalAuditLogStatement(
  db: D1Database, entry: AuditLogEntryInput, whereSql: string, whereParams: unknown[],
): D1PreparedStatement {
  return db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, before_json, after_json, ip_prefix, request_id)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${whereSql}`,
  ).bind(
    crypto.randomUUID(), entry.actorUserId, entry.actorRole, entry.action, entry.targetType, entry.targetId,
    serializeAuditPayload(entry.before), serializeAuditPayload(entry.after), maskIpPrefix(entry.ip), entry.requestId ?? null,
    ...whereParams,
  );
}

export async function listAuditLogs(
  db: D1Database, filters: AuditLogListFilters,
): Promise<{ items: AuditLogItem[]; page: number; limit: number; total: number }> {
  const page = Math.max(1, filters.page), limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [], params: unknown[] = [];
  if (filters.action) { clauses.push('action = ?'); params.push(filters.action); }
  if (filters.targetType) { clauses.push('target_type = ?'); params.push(filters.targetType); }
  if (filters.actorRole) { clauses.push('actor_role = ?'); params.push(filters.actorRole); }
  if (filters.q) { clauses.push('(target_id = ? OR request_id = ? OR target_id LIKE ?)'); params.push(filters.q, filters.q, `%${filters.q}%`); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [countRow, items] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM audit_logs ${where}`, ...params),
    queryAll<AuditLogItem>(
      db,
      `SELECT id, actor_user_id AS actorUserId, actor_role AS actorRole, action, target_type AS targetType,
         target_id AS targetId, before_json AS beforeJson, after_json AS afterJson, ip_prefix AS ipPrefix,
         request_id AS requestId, created_at AS createdAt
       FROM audit_logs ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      ...params, limit, (page - 1) * limit,
    ),
  ]);
  return { items, page, limit, total: Number(countRow?.total ?? 0) };
}
