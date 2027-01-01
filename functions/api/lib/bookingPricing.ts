import { getSweetboxPair } from '../../../src/shared/lib/seatRules';
import { MAX_REDEEM_STARS, MIN_REDEEM_STARS } from './loyaltyPolicy';
import { ApiError } from './response';
import { computeVoucherDiscount, type VoucherRecord } from './voucherPricing';
import type {
  BookingQuote,
  ComboCatalogRow,
  PricedCombo,
  PricedSeat,
  SeatPriceConfig,
} from './bookingPricingTypes';
export type {
  BookingQuote,
  ComboCatalogRow,
  PricedCombo,
  PricedSeat,
  SeatPriceConfig,
} from './bookingPricingTypes';
export { computeVoucherDiscount, type VoucherRecord } from './voucherPricing';

export const MIN_PAYABLE_AMOUNT = 10_000;

export function priceSeat(seatCode: string, prices: SeatPriceConfig): PricedSeat {
  const row = seatCode.charAt(0).toUpperCase();
  const cfg = prices.seatConfig;
  if (cfg) {
    if (cfg.sweetboxRows.includes(row)) return { seatCode, seatType: 'couple', price: Math.round(prices.sweetboxPrice / 2) };
    if (cfg.vipRows.includes(row)) return { seatCode, seatType: 'vip', price: prices.vipPrice };
    return { seatCode, seatType: 'standard', price: prices.basePrice };
  }
  if (row === 'I' && getSweetboxPair(seatCode)) {
    return { seatCode, seatType: 'couple', price: Math.round(prices.sweetboxPrice / 2) };
  }
  if (row >= 'D' && row <= 'H') return { seatCode, seatType: 'vip', price: prices.vipPrice };
  return { seatCode, seatType: 'standard', price: prices.basePrice };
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

  const rawVoucherDiscount = input.voucherRequested
    ? computeVoucherDiscount(input.voucher ?? null, subtotal, input.nowMs)
    : 0;
  const maxDiscount = Math.max(0, subtotal - MIN_PAYABLE_AMOUNT);
  const voucherDiscount = Math.min(rawVoucherDiscount, maxDiscount);
  const remaining = Math.max(0, subtotal - voucherDiscount);

  let starsUsed = 0;
  let starsDiscount = 0;
  if ((input.useStars ?? 0) > 0) {
    if (!input.isAuthenticated) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để sử dụng điểm Stars');
    }
    const requested = input.useStars ?? 0;
    const balance = input.availableStars ?? 0;
    if (!Number.isInteger(requested) || requested < MIN_REDEEM_STARS || requested > MAX_REDEEM_STARS) {
      throw new ApiError(
        400,
        'INVALID_STARS_AMOUNT',
        `Điểm Stars quy đổi phải là số nguyên từ ${MIN_REDEEM_STARS} đến ${MAX_REDEEM_STARS} Stars`,
      );
    }
    if (requested > balance) {
      throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư điểm Stars không đủ');
    }
    const maxRedeemable = Math.floor(Math.max(0, remaining - MIN_PAYABLE_AMOUNT) / 1000);
    if (maxRedeemable < MIN_REDEEM_STARS) {
      throw new ApiError(
        400,
        'INVALID_STARS_AMOUNT',
        'Đơn hàng sau ưu đãi không đủ điều kiện đổi tối thiểu 20 Stars (tổng thanh toán tối thiểu 10.000 đ)',
      );
    }
    starsUsed = Math.min(requested, maxRedeemable);
    starsDiscount = starsUsed * 1000;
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
    totalAmount: Math.max(MIN_PAYABLE_AMOUNT, remaining - starsDiscount),
  };
}
