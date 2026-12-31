import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { buildAuditLogStatement } from './auditLogRepository';
import type { AdminVoucherItem } from './adminTypes';
import type { AuditActorMeta } from '../routes/adminRouteShared';

export async function listAdminVouchers(db: D1Database): Promise<AdminVoucherItem[]> {
  const rows = await queryAll<{
    code: string;
    discount_type: 'FIXED' | 'PERCENT';
    value: number;
    min_order: number;
    max_usage: number;
    used_count: number;
    is_active: number;
  }>(db, 'SELECT code, discount_type, value, min_order, max_usage, used_count, is_active FROM vouchers ORDER BY code');
  return rows.map((row) => ({
    code: row.code,
    discountType: row.discount_type,
    value: row.value,
    minOrder: row.min_order,
    maxUsage: row.max_usage,
    usedCount: row.used_count,
    isActive: row.is_active === 1,
  }));
}

export interface CreateVoucherInput {
  code: string;
  discountType: 'FIXED' | 'PERCENT';
  value: number;
  minOrder: number;
  maxUsage: number;
  validFrom: string;
  validTo: string;
}

export async function createAdminVoucher(
  db: D1Database,
  input: CreateVoucherInput,
  audit?: AuditActorMeta,
): Promise<AdminVoucherItem> {
  const code = input.code.toUpperCase();
  const insertStmt = db.prepare(
    `INSERT INTO vouchers (code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, 1)`,
  ).bind(code, input.discountType, input.value, input.minOrder, input.maxUsage, input.validFrom, input.validTo);
  try {
    if (audit) {
      await db.batch([
        insertStmt,
        buildAuditLogStatement(db, {
          ...audit, action: 'VOUCHER_CREATED', targetType: 'voucher', targetId: code,
          after: { code, discountType: input.discountType, value: input.value, maxUsage: input.maxUsage },
        }),
      ]);
    } else {
      await insertStmt.run();
    }
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) {
      throw new ApiError(409, 'VOUCHER_EXISTS', 'Mã voucher đã tồn tại');
    }
    throw error;
  }
  return { ...input, code, usedCount: 0, isActive: true };
}

export async function toggleAdminVoucher(
  db: D1Database,
  code: string,
  isActive: boolean,
  audit?: AuditActorMeta,
): Promise<{ code: string; isActive: boolean }> {
  const prev = await queryFirst<{ is_active: number }>(db, 'SELECT is_active FROM vouchers WHERE upper(code) = upper(?) LIMIT 1', code);
  const result = await db.prepare('UPDATE vouchers SET is_active = ? WHERE upper(code) = upper(?)').bind(isActive ? 1 : 0, code).run();
  if (!result.meta.changes) throw new ApiError(404, 'VOUCHER_NOT_FOUND', 'Không tìm thấy voucher');
  if (audit) {
    await buildAuditLogStatement(db, {
      ...audit, action: 'VOUCHER_TOGGLED', targetType: 'voucher', targetId: code.toUpperCase(),
      before: { isActive: prev?.is_active === 1 },
      after: { isActive },
    }).run();
  }
  return { code: code.toUpperCase(), isActive };
}
