import { queryAll, queryFirst } from '../lib/db';

const SENSITIVE_KEY = /(password|token|secret|cookie|authorization|apikey)/i;

export interface AuditLogEntryInput {
  actorUserId: string;
  actorRole: 'ADMIN' | 'STAFF';
  action: string;
  targetType: string;
  targetId: string;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  requestId?: string | null;
}

export interface AuditLogItem {
  id: string;
  actorUserId: string;
  actorRole: 'ADMIN' | 'STAFF';
  action: string;
  targetType: string;
  targetId: string;
  beforeJson: string | null;
  afterJson: string | null;
  ipPrefix: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface AuditLogListFilters {
  page: number;
  limit: number;
  action?: string;
  targetType?: string;
  actorRole?: 'ADMIN' | 'STAFF';
  q?: string;
}

export function maskIpPrefix(rawIp?: string | null): string | null {
  const ip = rawIp?.trim();
  if (!ip) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (ip.includes(':')) {
    const groups = ip.split(':').filter(Boolean).slice(0, 3);
    return groups.length > 0 ? `${groups.join(':')}::/48` : '::/48';
  }
  return ip.slice(0, 16);
}

export function sanitizeAuditValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined || depth > 5) return value ?? null;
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

function serializeAuditPayload(value: unknown): string | null {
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

export async function listAuditLogs(
  db: D1Database,
  filters: AuditLogListFilters,
): Promise<{ items: AuditLogItem[]; page: number; limit: number; total: number }> {
  const page = Math.max(1, filters.page);
  const limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.action) { clauses.push('action = ?'); params.push(filters.action); }
  if (filters.targetType) { clauses.push('target_type = ?'); params.push(filters.targetType); }
  if (filters.actorRole) { clauses.push('actor_role = ?'); params.push(filters.actorRole); }
  if (filters.q) {
    clauses.push('(target_id = ? OR request_id = ? OR target_id LIKE ?)');
    params.push(filters.q, filters.q, `%${filters.q}%`);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const [countRow, items] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM audit_logs ${where}`, ...params),
    queryAll<AuditLogItem>(
      db,
      `SELECT id, actor_user_id AS actorUserId, actor_role AS actorRole, action,
         target_type AS targetType, target_id AS targetId, before_json AS beforeJson,
         after_json AS afterJson, ip_prefix AS ipPrefix, request_id AS requestId,
         created_at AS createdAt
       FROM audit_logs ${where}
       ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      ...params, limit, offset,
    ),
  ]);
  return { items, page, limit, total: Number(countRow?.total ?? 0) };
}
