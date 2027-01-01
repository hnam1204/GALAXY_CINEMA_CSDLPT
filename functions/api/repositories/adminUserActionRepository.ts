import { queryFirst } from '../lib/db';
import { getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement, buildConditionalAuditLogStatement } from './auditLogRepository';

async function loadTargetUser(db: D1Database, userId: string) {
  const row = await queryFirst<{ id: string; role: string; is_active: number; disabled_reason: string | null }>(
    db, 'SELECT id, role, is_active, disabled_reason FROM users WHERE id = ? LIMIT 1', userId,
  );
  if (!row) throw new ApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản người dùng');
  return row;
}

export async function updateAdminUserStatus(
  db: D1Database, userId: string, input: { isActive: boolean; reason?: string }, audit: AuditActorMeta,
): Promise<{ id: string; isActive: boolean }> {
  if (userId === audit.actorUserId) {
    throw new ApiError(400, 'CANNOT_MODIFY_SELF_ACCESS', 'Không thể tự khóa hoặc hạ quyền chính tài khoản của bạn.');
  }
  const target = await loadTargetUser(db, userId);
  const reason = input.reason?.trim() || null;

  if (input.isActive) {
    if (target.is_active === 1) throw new ApiError(409, 'USER_STATUS_UNCHANGED', 'Tài khoản đang hoạt động rồi.');
    const res = await db.prepare('UPDATE users SET is_active = 1, disabled_at = NULL, disabled_reason = NULL WHERE id = ? AND is_active = 0').bind(userId).run();
    if (Number(res.meta.changes ?? 0) !== 1) throw new ApiError(409, 'USER_STATUS_UNCHANGED', 'Tài khoản đã được mở khóa trước đó.');
    await buildAuditLogStatement(db, {
      ...audit, action: 'USER_ENABLED', targetType: 'user', targetId: userId,
      before: { isActive: false, role: target.role }, after: { isActive: true, role: target.role, reason },
    }).run();
    return { id: userId, isActive: true };
  }

  if (target.is_active === 0) throw new ApiError(409, 'USER_STATUS_UNCHANGED', 'Tài khoản đã bị khóa trước đó.');
  const [updated] = await db.batch([
    db.prepare(
      `UPDATE users SET is_active = 0, disabled_at = datetime('now'), disabled_reason = ?
       WHERE id = ? AND is_active = 1
         AND (role != 'ADMIN' OR (SELECT COUNT(*) FROM users WHERE role = 'ADMIN' AND is_active = 1 AND id != ?) >= 1)`,
    ).bind(reason, userId, userId),
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND is_active = 0)').bind(userId, userId),
  ]);
  if (Number(updated.meta.changes ?? 0) !== 1) {
    const fresh = await queryFirst<{ role: string; is_active: number }>(db, 'SELECT role, is_active FROM users WHERE id = ? LIMIT 1', userId);
    if (fresh?.role === 'ADMIN' && fresh.is_active === 1) {
      throw new ApiError(409, 'LAST_ADMIN_PROTECTED', 'Không thể khóa hoặc hạ quyền quản trị viên hoạt động cuối cùng.');
    }
    throw new ApiError(409, 'USER_STATUS_UNCHANGED', 'Tài khoản đã bị khóa trước đó.');
  }
  await buildAuditLogStatement(db, {
    ...audit, action: 'USER_DISABLED', targetType: 'user', targetId: userId,
    before: { isActive: true, role: target.role }, after: { isActive: false, role: target.role, reason },
  }).run();
  return { id: userId, isActive: false };
}

export async function updateAdminUserRole(
  db: D1Database, userId: string, input: { role: 'MEMBER' | 'STAFF' | 'ADMIN'; reason: string }, audit: AuditActorMeta,
): Promise<{ id: string; role: string }> {
  if (userId === audit.actorUserId) {
    throw new ApiError(400, 'CANNOT_MODIFY_SELF_ACCESS', 'Không thể tự khóa hoặc hạ quyền chính tài khoản của bạn.');
  }
  const target = await loadTargetUser(db, userId);
  const demotingAdmin = target.role === 'ADMIN' && input.role !== 'ADMIN';
  const [updated] = await db.batch([
    db.prepare(
      demotingAdmin
        ? `UPDATE users SET role = ? WHERE id = ? AND role = 'ADMIN'
           AND (is_active = 0 OR (SELECT COUNT(*) FROM users WHERE role = 'ADMIN' AND is_active = 1 AND id != ?) >= 1)`
        : 'UPDATE users SET role = ? WHERE id = ?',
    ).bind(...(demotingAdmin ? [input.role, userId, userId] : [input.role, userId])),
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND role = ?)').bind(userId, userId, input.role),
    buildConditionalAuditLogStatement(
      db,
      { ...audit, action: 'USER_ROLE_CHANGED', targetType: 'user', targetId: userId, before: { role: target.role }, after: { role: input.role, reason: input.reason.trim() } },
      'EXISTS (SELECT 1 FROM users WHERE id = ? AND role = ?)',
      [userId, input.role],
    ),
  ]);
  if (Number(updated.meta.changes ?? 0) !== 1) {
    throw new ApiError(409, 'LAST_ADMIN_PROTECTED', 'Không thể khóa hoặc hạ quyền quản trị viên hoạt động cuối cùng.');
  }
  return { id: userId, role: input.role };
}

export async function adjustAdminUserStars(
  db: D1Database, userId: string, input: { delta: number; reason: string }, audit: AuditActorMeta,
): Promise<{ id: string; delta: number; entryId: string }> {
  await loadTargetUser(db, userId);
  const entryId = crypto.randomUUID(), idempotencyKey = `admin-adjust:${entryId}`, expiresAt = getCurrentVnYearEndUtc(), reason = input.reason.trim();
  if (input.delta < 0) {
    const need = Math.abs(input.delta);
    const [ins] = await db.batch([
      db.prepare(
        `INSERT INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at, description)
         SELECT ?, ?, NULL, ?, 'ADMIN_ADJUST', ?, ?, ?
         WHERE (
           COALESCE((SELECT SUM(delta) FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))), 0)
           - COALESCE((SELECT SUM(stars_used) FROM bookings WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now')), 0)
         ) >= ?`,
      ).bind(entryId, userId, input.delta, idempotencyKey, expiresAt, reason, userId, userId, need),
      buildConditionalAuditLogStatement(
        db,
        { ...audit, action: 'USER_STARS_ADJUSTED', targetType: 'user', targetId: userId, after: { delta: input.delta, reason, entryId } },
        'EXISTS (SELECT 1 FROM stars_ledger WHERE id = ?)',
        [entryId],
      ),
    ]);
    if (ins.meta.changes !== 1) throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư Stars khả dụng không đủ để trừ.');
    return { id: userId, delta: input.delta, entryId };
  }

  await db.batch([
    db.prepare(`INSERT INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at, description) VALUES (?, ?, NULL, ?, 'ADMIN_ADJUST', ?, ?, ?)`)
      .bind(entryId, userId, input.delta, idempotencyKey, expiresAt, reason),
    buildAuditLogStatement(db, { ...audit, action: 'USER_STARS_ADJUSTED', targetType: 'user', targetId: userId, after: { delta: input.delta, reason, entryId } }),
  ]);
  return { id: userId, delta: input.delta, entryId };
}
