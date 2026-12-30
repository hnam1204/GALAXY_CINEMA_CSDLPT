import { describe, expect, it } from 'vitest';
import { calculateBookingQuote, MIN_PAYABLE_AMOUNT } from '../bookingPricing';
import { ACTIVE_VOUCHER, COMBOS, SEAT_PRICES } from './bookingPricing.fixtures';

describe('bookingPricing promotions', () => {
  it('keeps the payable amount above the VietQR minimum', () => {
    const quote = calculateBookingQuote({ seats: ['A1'], seatPrices: { basePrice: 15000, vipPrice: 15000, sweetboxPrice: 30000 }, requestedCombos: [], comboCatalog: COMBOS, voucher: { ...ACTIVE_VOUCHER, value: 50000, min_order: 0 }, voucherRequested: true });
    expect(quote.totalAmount).toBe(MIN_PAYABLE_AMOUNT);
    expect(() => calculateBookingQuote({ seats: ['A1'], seatPrices: { basePrice: 15000, vipPrice: 15000, sweetboxPrice: 30000 }, requestedCombos: [], comboCatalog: COMBOS, voucher: { ...ACTIVE_VOUCHER, value: 50000, min_order: 0 }, voucherRequested: true, useStars: 20, availableStars: 20, isAuthenticated: true })).toThrow(/không đủ điều kiện đổi tối thiểu 20 Stars/);
  });

  it('calculates seats, combos, voucher, and Stars together', () => {
    const quote = calculateBookingQuote({ seats: ['A1', 'E5'], seatPrices: SEAT_PRICES, requestedCombos: [{ comboId: 'combo-1-big', quantity: 1 }], comboCatalog: COMBOS, voucher: ACTIVE_VOUCHER, voucherRequested: true, useStars: 20, availableStars: 40, isAuthenticated: true, nowMs: Date.parse('2026-12-29T12:00:00Z') });
    expect(quote.seatTotal).toBe(170000);
    expect(quote.comboTotal).toBe(89000);
    expect(quote.subtotal).toBe(259000);
    expect(quote.voucherDiscount).toBe(20000);
    expect(quote.starsUsed).toBe(20);
    expect(quote.starsDiscount).toBe(20000);
    expect(quote.totalAmount).toBe(219000);
  });

  it('rejects expired voucher or order below min_order', () => {
    expect(() => calculateBookingQuote({ seats: ['A1'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, voucher: ACTIVE_VOUCHER, voucherRequested: true, nowMs: Date.parse('2026-12-29T12:00:00Z') })).toThrow(/tối thiểu/);
    expect(() => calculateBookingQuote({ seats: ['E5', 'E6'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, voucher: { ...ACTIVE_VOUCHER, valid_to: '2026-01-02T00:00:00Z' }, voucherRequested: true, nowMs: Date.parse('2026-12-29T12:00:00Z') })).toThrow(/hết hạn/);
  });
});
