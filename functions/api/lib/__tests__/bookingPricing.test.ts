import { describe, expect, it } from 'vitest';
import { calculateBookingQuote, MIN_PAYABLE_AMOUNT, priceSeat, type VoucherRecord } from '../bookingPricing';

const SEAT_PRICES = { basePrice: 75000, vipPrice: 95000, sweetboxPrice: 190000 };
const COMBOS = [
  { id: 'combo-1-big', name: 'iCombo 1 Big', price: 89000 },
  { id: 'combo-2-big', name: 'iCombo 2 Big', price: 109000 },
];

const ACTIVE_VOUCHER: VoucherRecord = {
  code: 'GALAXY20',
  discount_type: 'FIXED',
  value: 20000,
  min_order: 100000,
  max_usage: 100,
  used_count: 5,
  valid_from: '2026-01-01T00:00:00Z',
  valid_to: '2027-12-31T23:59:59Z',
  is_active: 1,
};

describe('bookingPricing', () => {
  it('prices standard, VIP, and sweetbox seats accurately', () => {
    expect(priceSeat('A1', SEAT_PRICES)).toEqual({ seatCode: 'A1', seatType: 'standard', price: 75000 });
    expect(priceSeat('E5', SEAT_PRICES)).toEqual({ seatCode: 'E5', seatType: 'vip', price: 95000 });
    expect(priceSeat('I2', SEAT_PRICES)).toEqual({ seatCode: 'I2', seatType: 'couple', price: 95000 });
  });

  it('prices a Sweetbox pair at one sweetbox price', () => {
    const quote = calculateBookingQuote({
      seats: ['I1', 'I2'],
      seatPrices: SEAT_PRICES,
      requestedCombos: [],
      comboCatalog: COMBOS,
    });
    expect(quote.seatTotal).toBe(190000);
    expect(quote.seatItems.every((seat) => seat.price === 95000)).toBe(true);
  });

  it('keeps the payable amount above the VietQR minimum and rejects Stars when remaining is too low', () => {
    const voucherOnly = calculateBookingQuote({
      seats: ['A1'],
      seatPrices: { basePrice: 15000, vipPrice: 15000, sweetboxPrice: 30000 },
      requestedCombos: [],
      comboCatalog: COMBOS,
      voucher: { ...ACTIVE_VOUCHER, value: 50000, min_order: 0 },
      voucherRequested: true,
    });
    expect(voucherOnly.totalAmount).toBe(MIN_PAYABLE_AMOUNT);

    expect(() =>
      calculateBookingQuote({
        seats: ['A1'],
        seatPrices: { basePrice: 15000, vipPrice: 15000, sweetboxPrice: 30000 },
        requestedCombos: [],
        comboCatalog: COMBOS,
        voucher: { ...ACTIVE_VOUCHER, value: 50000, min_order: 0 },
        voucherRequested: true,
        useStars: 20,
        availableStars: 20,
        isAuthenticated: true,
      }),
    ).toThrow(/không đủ điều kiện đổi tối thiểu 20 Stars/);
  });

  it('enforces flexible 20-100 Stars redemption range', () => {
    expect(() =>
      calculateBookingQuote({
        seats: ['E5', 'E6'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        useStars: 10,
        availableStars: 50,
        isAuthenticated: true,
      }),
    ).toThrow(/từ 20 đến 100/);

    expect(() =>
      calculateBookingQuote({
        seats: ['E5', 'E6'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        useStars: 120,
        availableStars: 150,
        isAuthenticated: true,
      }),
    ).toThrow(/từ 20 đến 100/);

    const quote = calculateBookingQuote({
      seats: ['E5', 'E6'],
      seatPrices: SEAT_PRICES,
      requestedCombos: [],
      comboCatalog: COMBOS,
      useStars: 50,
      availableStars: 80,
      isAuthenticated: true,
    });
    expect(quote.starsUsed).toBe(50);
    expect(quote.starsDiscount).toBe(50000);
    expect(quote.totalAmount).toBe(140000);
  });

  it('calculates seats + combos + valid FIXED voucher + Stars redemption', () => {
    const quote = calculateBookingQuote({
      seats: ['A1', 'E5'],
      seatPrices: SEAT_PRICES,
      requestedCombos: [{ comboId: 'combo-1-big', quantity: 1 }],
      comboCatalog: COMBOS,
      voucher: ACTIVE_VOUCHER,
      voucherRequested: true,
      useStars: 20,
      availableStars: 40,
      isAuthenticated: true,
      nowMs: Date.parse('2026-12-29T12:00:00Z'),
    });
    expect(quote.seatTotal).toBe(170000);
    expect(quote.comboTotal).toBe(89000);
    expect(quote.subtotal).toBe(259000);
    expect(quote.voucherDiscount).toBe(20000);
    expect(quote.starsUsed).toBe(20);
    expect(quote.starsDiscount).toBe(20000);
    expect(quote.totalAmount).toBe(219000);
  });

  it('rejects expired voucher or order below min_order', () => {
    expect(() =>
      calculateBookingQuote({
        seats: ['A1'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        voucher: ACTIVE_VOUCHER,
        voucherRequested: true,
        nowMs: Date.parse('2026-12-29T12:00:00Z'),
      }),
    ).toThrow(/tối thiểu/);

    expect(() =>
      calculateBookingQuote({
        seats: ['E5', 'E6'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        voucher: { ...ACTIVE_VOUCHER, valid_to: '2026-01-02T00:00:00Z' },
        voucherRequested: true,
        nowMs: Date.parse('2026-12-29T12:00:00Z'),
      }),
    ).toThrow(/hết hạn/);
  });

  it('rejects Stars redemption when unauthenticated or insufficient balance', () => {
    expect(() =>
      calculateBookingQuote({
        seats: ['E5'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        useStars: 20,
        availableStars: 20,
        isAuthenticated: false,
      }),
    ).toThrow(/đăng nhập/);

    expect(() =>
      calculateBookingQuote({
        seats: ['E5'],
        seatPrices: SEAT_PRICES,
        requestedCombos: [],
        comboCatalog: COMBOS,
        useStars: 40,
        availableStars: 20,
        isAuthenticated: true,
      }),
    ).toThrow(/không đủ/);
  });
});
