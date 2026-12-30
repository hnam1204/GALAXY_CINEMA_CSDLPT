import { getSweetboxPair } from '../../../src/shared/lib/seatRules';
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
    if (requested < 20 || requested % 20 !== 0) {
      throw new ApiError(400, 'INVALID_STARS', 'Điểm Stars quy đổi phải là bội số của 20');
    }
    if (requested > balance) {
      throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư điểm Stars không đủ');
    }
    const maxStarsUnits = Math.floor(
      Math.min(remaining, Math.max(0, maxDiscount - voucherDiscount)) / 20_000,
    );
    starsUsed = Math.min(requested / 20, maxStarsUnits) * 20;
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
