import { ApiError } from './response';

export interface VoucherRecord {
  code: string; discount_type: 'FIXED' | 'PERCENT'; value: number; min_order: number;
  max_usage: number; used_count: number; valid_from: string | null; valid_to: string | null;
  is_active: number; owner_user_id?: string | null;
}

export function computeVoucherDiscount(voucher: VoucherRecord | null, subtotal: number, nowMs = Date.now()): number {
  if (!voucher) throw new ApiError(400, 'INVALID_VOUCHER', 'Mã khuyến mãi không tồn tại');
  if (voucher.is_active !== 1) throw new ApiError(400, 'VOUCHER_INACTIVE', 'Mã khuyến mãi đã ngừng áp dụng');
  if (voucher.valid_from && Date.parse(voucher.valid_from) > nowMs) throw new ApiError(400, 'VOUCHER_NOT_STARTED', 'Mã khuyến mãi chưa đến thời gian áp dụng');
  if (voucher.valid_to && Date.parse(voucher.valid_to) < nowMs) throw new ApiError(400, 'VOUCHER_EXPIRED', 'Mã khuyến mãi đã hết hạn');
  if (voucher.max_usage > 0 && voucher.used_count >= voucher.max_usage) throw new ApiError(400, 'VOUCHER_EXHAUSTED', 'Mã khuyến mãi đã hết lượt sử dụng');
  if (subtotal < voucher.min_order) throw new ApiError(400, 'VOUCHER_MIN_ORDER', `Đơn hàng tối thiểu ${voucher.min_order.toLocaleString('vi-VN')} đ để dùng mã này`);
  const raw = voucher.discount_type === 'PERCENT' ? Math.floor((subtotal * voucher.value) / 100) : voucher.value;
  return Math.min(subtotal, Math.max(0, raw));
}
