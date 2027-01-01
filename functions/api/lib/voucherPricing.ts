import { ApiError } from './response';

export interface VoucherRecord {
  code: string; discount_type: 'FIXED' | 'PERCENT'; value: number; min_order: number;
  max_usage: number; used_count: number; valid_from: string | null; valid_to: string | null;
  is_active: number; owner_user_id?: string | null; max_discount?: number | null;
}

// Date-only campaigns use whole Vietnamese calendar days. D1 timestamps are UTC.
export function voucherBoundary(value: string, end: boolean): number {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return Date.parse(value + 'T00:00:00+07:00') + (end ? 86_400_000 : 0);
  }
  const utc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value);
  return Date.parse(utc ? value.replace(' ', 'T') + 'Z' : value);
}

export function computeVoucherDiscount(voucher: VoucherRecord | null, subtotal: number, nowMs = Date.now()): number {
  if (!voucher) throw new ApiError(400, 'INVALID_VOUCHER', 'Mã khuyến mãi không tồn tại');
  if (voucher.is_active !== 1) throw new ApiError(400, 'VOUCHER_INACTIVE', 'Mã khuyến mãi đã ngừng áp dụng');
  if (voucher.valid_from && !(voucherBoundary(voucher.valid_from, false) <= nowMs)) throw new ApiError(400, 'VOUCHER_NOT_STARTED', 'Mã khuyến mãi chưa đến thời gian áp dụng');
  if (voucher.valid_to && !(voucherBoundary(voucher.valid_to, true) > nowMs)) throw new ApiError(400, 'VOUCHER_EXPIRED', 'Mã khuyến mãi đã hết hạn');
  if (voucher.max_usage > 0 && voucher.used_count >= voucher.max_usage) throw new ApiError(400, 'VOUCHER_EXHAUSTED', 'Mã khuyến mãi đã hết lượt sử dụng');
  if (subtotal < voucher.min_order) throw new ApiError(400, 'VOUCHER_MIN_ORDER', `Đơn hàng tối thiểu ${voucher.min_order.toLocaleString('vi-VN')} đ để dùng mã này`);
  const raw = voucher.discount_type === 'PERCENT' ? Math.floor((subtotal * voucher.value) / 100) : voucher.value;
  const capped = voucher.discount_type === 'PERCENT' && voucher.max_discount && voucher.max_discount > 0
    ? Math.min(raw, voucher.max_discount) : raw;
  return Math.min(subtotal, Math.max(0, capped));
}
