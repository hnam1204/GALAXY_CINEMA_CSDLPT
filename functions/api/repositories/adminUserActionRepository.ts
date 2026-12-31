import { queryFirst } from '../lib/db';
import { getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

async function loadTargetUser(db: D1Database, userId: string) {
  const row = await queryFirst<{ id: string; role: string; is_active: number; disabled_reason: string | null }>(
    db, 'SELECT id, role, is_active, disabled_reason FROM users WHERE id = ? LIMIT 1', userId,
  );
  if (!row) throw new ApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản người dùng');
  return row;
}

async function assertOtherActiveAdminExists(db: D1Database, excludeUserId: string) {
  const row = await queryFirst<{ n: number }>(
    db, "SELECT COUNT(*) AS n FROM users WHERE role = 'ADMIN' AND is_active = 1 AND id <> ?", excludeUserId,
  );
  if (Number(row?.n ?? 0) < 1) {
    throw new ApiError(409, 'LAST_ADMIN_PROTECTED', 'Không thể khóa hoặc hạ quyền quản trị viên hoạt động cuối cùng.');
  }
}

export async function updateAdminUserStatus(
  db: D1Database, userId: string, input: { isActive: boolean; reason?: string }, audit: AuditActorMeta,
): Promise<{ id: string; isActive: boolean }> {
  if (userId === audit.actorUserId) {
    throw new ApiError(400, 'CANNOT_MODIFY_SELF_ACCESS', 'Không thể tự khóa hoặc hạ quyền chính tài khoản của bạn.');
  }
  const target = await loadTargetUser(db, userId);
  if (!input.isActive && target.role === 'ADMIN' && target.is_active === 1) {
    await assertOtherActiveAdminExists(db, userId);
  }
  const reason = input.reason?.trim() || null;
  const stmts: D1PreparedStatement[] = [
    db.prepare(
      input.isActive
        ? 'UPDATE users SET is_active = 1, disabled_at = NULL, disabled_reason = NULL WHERE id = ?'
        : "UPDATE users SET is_active = 0, disabled_at = datetime('now'), disabled_reason = ? WHERE id = ?",
    ).bind(...(input.isActive ? [userId] : [reason, userId])),
  ];
  if (!input.isActive) {
    stmts.push(db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId));
  }
  stmts.push(buildAuditLogStatement(db, {
    ...audit,
    action: input.isActive ? 'USER_ENABLED' : 'USER_DISABLED',
    targetType: 'user', targetId: userId,
    before: { isActive: target.is_active === 1, role: target.role },
    after: { isActive: input.isActive, role: target.role, reason },
  }));
  await db.batch(stmts);
  return { id: userId, isActive: input.isActive };
}

export async function updateAdminUserRole(
  db: D1Database, userId: string, input: { role: 'MEMBER' | 'STAFF' | 'ADMIN'; reason: string }, audit: AuditActorMeta,
): Promise<{ id: string; role: string }> {
  if (userId === audit.actorUserId) {
    throw new ApiError(400, 'CANNOT_MODIFY_SELF_ACCESS', 'Không thể tự khóa hoặc hạ quyền chính tài khoản của bạn.');
  }
  const target = await loadTargetUser(db, userId);
  if (target.role === 'ADMIN' && input.role !== 'ADMIN' && target.is_active === 1) {
    await assertOtherActiveAdminExists(db, userId);
  }
  await db.batch([
    db.prepare('UPDATE users SET role = ? WHERE id = ?').bind(input.role, userId),
    db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
    buildAuditLogStatement(db, {
      ...audit, action: 'USER_ROLE_CHANGED', targetType: 'user', targetId: userId,
      before: { role: target.role }, after: { role: input.role, reason: input.reason.trim() },
    }),
  ]);
  return { id: userId, role: input.role };
}

export async function adjustAdminUserStars(
  db: D1Database, userId: string, input: { delta: number; reason: string }, audit: AuditActorMeta,
): Promise<{ id: string; delta: number; entryId: string }> {
  await loadTargetUser(db, userId);
  const entryId = crypto.randomUUID();
  const idempotencyKey = `admin-adjust:${entryId}`;
  const expiresAt = input.delta > 0 ? getCurrentVnYearEndUtc() : null;
  const reason = input.reason.trim();

  if (input.delta < 0) {
    const need = Math.abs(input.delta);
    const [ins] = await db.batch([
      db.prepare(
        `INSERT INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at, description)
         SELECT ?, ?, NULL, ?, 'ADMIN_ADJUST', ?, NULL, ?
         WHERE (
           COALESCE((SELECT SUM(delta) FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))), 0)
           - COALESCE((SELECT SUM(stars_used) FROM bookings WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now')), 0)
         ) >= ?`,
      ).bind(entryId, userId, input.delta, idempotencyKey, reason, userId, userId, need),
      db.prepare(
        `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, before_json, after_json, ip_prefix, request_id)
         SELECT ?, ?, ?, 'USER_STARS_ADJUSTED', 'user', ?, NULL, ?, ?, ?
         WHERE EXISTS (SELECT 1 FROM stars_ledger WHERE id = ?)`,
      ).bind(crypto.randomUUID(), audit.actorUserId, audit.actorRole, userId, JSON.stringify({ delta: input.delta, reason, entryId }), audit.ip ? audit.ip.split('.').slice(0, 3).join('.') : null, audit.requestId, entryId),
    ]);
    if (ins.meta.changes !== 1) {
      throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư Stars khả dụng không đủ để trừ.');
    }
    return { id: userId, delta: input.delta, entryId };
  }

  await db.batch([
    db.prepare(
      `INSERT INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at, description)
       VALUES (?, ?, NULL, ?, 'ADMIN_ADJUST', ?, ?, ?)`,
    ).bind(entryId, userId, input.delta, idempotencyKey, expiresAt, reason),
    buildAuditLogStatement(db, {
      ...audit, action: 'USER_STARS_ADJUSTED', targetType: 'user', targetId: userId,
      after: { delta: input.delta, reason, entryId },
    }),
  ]);
  return { id: userId, delta: input.delta, entryId };
}
