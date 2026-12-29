import { ApiError } from './response';

export interface SeatPriceConfig {
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
}

export interface PricedSeat {
  seatCode: string;
  seatType: 'standard' | 'vip' | 'couple';
  price: number;
}

export interface ComboCatalogRow {
  id: string;
  name: string;
  price: number;
}

export interface PricedCombo {
  comboId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface VoucherRecord {
  code: string;
  discount_type: 'FIXED' | 'PERCENT';
  value: number;
  min_order: number;
  max_usage: number;
  used_count: number;
  valid_from: string | null;
  valid_to: string | null;
  is_active: number;
}

export interface BookingQuote {
  seatItems: PricedSeat[];
  comboItems: PricedCombo[];
  seatTotal: number;
  comboTotal: number;
  subtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  starsUsed: number;
  starsDiscount: number;
  totalAmount: number;
}

export function priceSeat(seatCode: string, prices: SeatPriceConfig): PricedSeat {
  const row = seatCode.charAt(0).toUpperCase();
  if (row === 'I') return { seatCode, seatType: 'couple', price: prices.sweetboxPrice };
  if (row >= 'D' && row <= 'H') return { seatCode, seatType: 'vip', price: prices.vipPrice };
  return { seatCode, seatType: 'standard', price: prices.basePrice };
}

export function computeVoucherDiscount(
  voucher: VoucherRecord | null,
  subtotal: number,
  nowMs = Date.now(),
): number {
  if (!voucher) throw new ApiError(400, 'INVALID_VOUCHER', 'Mã khuyến mãi không tồn tại');
  if (voucher.is_active !== 1) {
    throw new ApiError(400, 'VOUCHER_INACTIVE', 'Mã khuyến mãi đã ngừng áp dụng');
  }
  if (voucher.valid_from && Date.parse(voucher.valid_from) > nowMs) {
    throw new ApiError(400, 'VOUCHER_NOT_STARTED', 'Mã khuyến mãi chưa đến thời gian áp dụng');
  }
  if (voucher.valid_to && Date.parse(voucher.valid_to) < nowMs) {
    throw new ApiError(400, 'VOUCHER_EXPIRED', 'Mã khuyến mãi đã hết hạn');
  }
  if (voucher.max_usage > 0 && voucher.used_count >= voucher.max_usage) {
    throw new ApiError(400, 'VOUCHER_EXHAUSTED', 'Mã khuyến mãi đã hết lượt sử dụng');
  }
  if (subtotal < voucher.min_order) {
    throw new ApiError(
      400,
      'VOUCHER_MIN_ORDER',
      `Đơn hàng tối thiểu ${voucher.min_order.toLocaleString('vi-VN')} đ để dùng mã này`,
    );
  }
  const raw =
    voucher.discount_type === 'PERCENT'
      ? Math.floor((subtotal * voucher.value) / 100)
      : voucher.value;
  return Math.min(subtotal, Math.max(0, raw));
}

export function calculateBookingQuote(input: {
  seats: string[];
  seatPrices: SeatPriceConfig;
  requestedCombos: { comboId: string; quantity: number }[];
  comboCatalog: ComboCatalogRow[];
  voucher?: VoucherRecord | null;
  voucherRequested?: boolean;
  useStars?: number;
  availableStars?: number;
  isAuthenticated?: boolean;
  nowMs?: number;
}): BookingQuote {
  const seatItems = input.seats.map((code) => priceSeat(code, input.seatPrices));
  const seatTotal = seatItems.reduce((sum, item) => sum + item.price, 0);

  const catalogMap = new Map(input.comboCatalog.map((c) => [c.id, c]));
  const comboItems: PricedCombo[] = [];
  for (const req of input.requestedCombos) {
    if (req.quantity <= 0) continue;
    const found = catalogMap.get(req.comboId);
    if (!found) throw new ApiError(400, 'INVALID_COMBO', `Combo ${req.comboId} không tồn tại`);
    comboItems.push({
      comboId: found.id,
      name: found.name,
      quantity: req.quantity,
      unitPrice: found.price,
    });
  }
  const comboTotal = comboItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const subtotal = seatTotal + comboTotal;

  const voucherDiscount = input.voucherRequested
    ? computeVoucherDiscount(input.voucher ?? null, subtotal, input.nowMs)
    : 0;
  const remaining = Math.max(0, subtotal - voucherDiscount);

  let starsUsed = 0;
  let starsDiscount = 0;
  if ((input.useStars ?? 0) > 0) {
    if (!input.isAuthenticated) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để sử dụng điểm Stars');
    }
    const requested = input.useStars ?? 0;
    const balance = input.availableStars ?? 0;
    if (requested < 20 || requested % 20 !== 0) {
      throw new ApiError(400, 'INVALID_STARS', 'Điểm Stars quy đổi phải là bội số của 20');
    }
    if (requested > balance) {
      throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư điểm Stars không đủ');
    }
    starsUsed = requested;
    starsDiscount = Math.min(remaining, starsUsed * 1000);
  }

  return {
    seatItems,
    comboItems,
    seatTotal,
    comboTotal,
    subtotal,
    voucherCode: input.voucherRequested && input.voucher ? input.voucher.code : null,
    voucherDiscount,
    starsUsed,
    starsDiscount,
    totalAmount: Math.max(0, remaining - starsDiscount),
  };
}
