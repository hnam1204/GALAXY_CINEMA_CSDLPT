import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { buildAuditLogStatement, buildConditionalAuditLogStatement } from './auditLogRepository';
import type { AdminVoucherItem } from './adminTypes';
import type { AuditActorMeta } from '../routes/adminRouteShared';

export interface AdminVoucherRichItem extends AdminVoucherItem {
  validFrom: string | null; validTo: string | null; ownerUserId: string | null; maxDiscount: number | null;
}

export async function listAdminVouchers(db: D1Database): Promise<AdminVoucherRichItem[]> {
  const rows = await queryAll<{
    code: string; discount_type: 'FIXED' | 'PERCENT'; value: number; min_order: number; max_usage: number;
    used_count: number; is_active: number; valid_from: string | null; valid_to: string | null; owner_user_id: string | null; max_discount: number | null;
  }>(db, 'SELECT code, discount_type, value, min_order, max_usage, used_count, is_active, valid_from, valid_to, owner_user_id, max_discount FROM vouchers ORDER BY code');
  return rows.map((row) => ({
    code: row.code, discountType: row.discount_type, value: row.value, minOrder: row.min_order,
    maxUsage: row.max_usage, usedCount: row.used_count, isActive: row.is_active === 1,
    validFrom: row.valid_from, validTo: row.valid_to, ownerUserId: row.owner_user_id, maxDiscount: row.max_discount ?? null,
  }));
}

export async function listAdminVouchersPaginated(
  db: D1Database,
  filters: { page: number; limit: number; isActive?: boolean; scope?: 'ALL' | 'PUBLIC' | 'STARS_REWARD'; q?: string },
) {
  const page = Math.max(1, filters.page), limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [], params: unknown[] = [];
  if (filters.isActive !== undefined) { clauses.push('is_active = ?'); params.push(filters.isActive ? 1 : 0); }
  if (filters.scope === 'PUBLIC') clauses.push('owner_user_id IS NULL');
  else if (filters.scope === 'STARS_REWARD') clauses.push('owner_user_id IS NOT NULL');
  if (filters.q) { clauses.push('upper(code) LIKE ?'); params.push(`%${filters.q.toUpperCase()}%`); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [countRow, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM vouchers ${where}`, ...params),
    queryAll<{
      code: string; discount_type: 'FIXED' | 'PERCENT'; value: number; min_order: number; max_usage: number;
      used_count: number; is_active: number; valid_from: string | null; valid_to: string | null; owner_user_id: string | null; max_discount: number | null;
    }>(db, `SELECT code, discount_type, value, min_order, max_usage, used_count, is_active, valid_from, valid_to, owner_user_id, max_discount FROM vouchers ${where} ORDER BY is_active DESC, code ASC LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit),
  ]);
  return {
    items: rows.map((row): AdminVoucherRichItem => ({
      code: row.code, discountType: row.discount_type, value: row.value, minOrder: row.min_order,
      maxUsage: row.max_usage, usedCount: row.used_count, isActive: row.is_active === 1,
      validFrom: row.valid_from, validTo: row.valid_to, ownerUserId: row.owner_user_id, maxDiscount: row.max_discount ?? null,
    })),
    page, limit, total: Number(countRow?.total ?? 0),
  };
}

export interface CreateVoucherInput {
  code: string; discountType: 'FIXED' | 'PERCENT'; value: number; minOrder: number; maxUsage: number; validFrom: string; validTo: string; maxDiscount?: number | null;
}

export async function createAdminVoucher(db: D1Database, input: CreateVoucherInput, audit?: AuditActorMeta): Promise<AdminVoucherItem> {
  const code = input.code.toUpperCase();
  const maxDiscount = input.discountType === 'PERCENT' && input.maxDiscount && input.maxDiscount > 0 ? input.maxDiscount : null;
  const insertStmt = db.prepare(
    `INSERT INTO vouchers (code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active, max_discount) VALUES (?, ?, ?, ?, ?, 0, ?, ?, 1, ?)`,
  ).bind(code, input.discountType, input.value, input.minOrder, input.maxUsage, input.validFrom, input.validTo, maxDiscount);
  try {
    if (audit) {
      await db.batch([insertStmt, buildAuditLogStatement(db, { ...audit, action: 'VOUCHER_CREATED', targetType: 'voucher', targetId: code, after: { code, discountType: input.discountType, value: input.value, maxUsage: input.maxUsage } })]);
    } else await insertStmt.run();
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) throw new ApiError(409, 'VOUCHER_EXISTS', 'Mã voucher đã tồn tại');
    throw error;
  }
  return { ...input, code, usedCount: 0, isActive: true };
}

export async function toggleAdminVoucher(
  db: D1Database, code: string, patch: { isActive?: boolean; maxUsage?: number; validTo?: string }, audit?: AuditActorMeta,
): Promise<{ code: string; isActive: boolean }> {
  const prev = await queryFirst<{ is_active: number; max_usage: number; used_count: number; valid_from: string | null; valid_to: string | null }>(
    db, 'SELECT is_active, max_usage, used_count, valid_from, valid_to FROM vouchers WHERE upper(code) = upper(?) LIMIT 1', code,
  );
  if (!prev) throw new ApiError(404, 'VOUCHER_NOT_FOUND', 'Không tìm thấy voucher');
  const nextActive = patch.isActive !== undefined ? patch.isActive : prev.is_active === 1;
  const nextMax = patch.maxUsage !== undefined ? patch.maxUsage : prev.max_usage;
  const nextTo = patch.validTo !== undefined ? patch.validTo : prev.valid_to;
  if (patch.validTo && prev.valid_from && patch.validTo < prev.valid_from.slice(0, 10)) {
    throw new ApiError(400, 'INVALID_VOUCHER_DATES', 'Ngày kết thúc voucher phải lớn hơn hoặc bằng ngày bắt đầu.');
  }
  const activeUsageExpr = `(used_count + (SELECT COUNT(*) FROM bookings WHERE upper(voucher_code) = upper(vouchers.code) AND status = 'PENDING' AND expires_at > datetime('now')))`;
  const stmts: D1PreparedStatement[] = [
    db.prepare(
      nextMax > 0
        ? `UPDATE vouchers SET is_active = ?, max_usage = ?, valid_to = ? WHERE upper(code) = upper(?) AND ${activeUsageExpr} <= ?`
        : 'UPDATE vouchers SET is_active = ?, max_usage = ?, valid_to = ? WHERE upper(code) = upper(?)',
    ).bind(...(nextMax > 0 ? [nextActive ? 1 : 0, nextMax, nextTo, code, nextMax] : [nextActive ? 1 : 0, nextMax, nextTo, code])),
  ];
  if (audit) {
    stmts.push(buildConditionalAuditLogStatement(
      db,
      { ...audit, action: 'VOUCHER_TOGGLED', targetType: 'voucher', targetId: code.toUpperCase(), before: { isActive: prev.is_active === 1, maxUsage: prev.max_usage, validTo: prev.valid_to }, after: { isActive: nextActive, maxUsage: nextMax, validTo: nextTo } },
      nextMax > 0 ? `EXISTS (SELECT 1 FROM vouchers WHERE upper(code) = upper(?) AND ${activeUsageExpr} <= ?)` : 'EXISTS (SELECT 1 FROM vouchers WHERE upper(code) = upper(?))',
      nextMax > 0 ? [code, nextMax] : [code],
    ));
  }
  const [updated] = await db.batch(stmts);
  if (Number(updated.meta.changes ?? 0) !== 1) {
    throw new ApiError(400, 'INVALID_VOUCHER_VALUE', 'Giới hạn lượt dùng tối đa không được nhỏ hơn tổng lượt đã sử dụng và đang giữ chỗ.');
  }
  return { code: code.toUpperCase(), isActive: nextActive };
}
