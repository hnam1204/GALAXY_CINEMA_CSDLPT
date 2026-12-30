import { describe, expect, it } from 'vitest';
import { calculateBookingQuote, priceSeat } from '../bookingPricing';
import { COMBOS, SEAT_PRICES } from './bookingPricing.fixtures';

describe('bookingPricing seats and Stars', () => {
  it('prices standard, VIP, and sweetbox seats accurately', () => {
    expect(priceSeat('A1', SEAT_PRICES)).toEqual({ seatCode: 'A1', seatType: 'standard', price: 75000 });
    expect(priceSeat('E5', SEAT_PRICES)).toEqual({ seatCode: 'E5', seatType: 'vip', price: 95000 });
    expect(priceSeat('I2', SEAT_PRICES)).toEqual({ seatCode: 'I2', seatType: 'couple', price: 95000 });
  });

  it('prices a Sweetbox pair at one sweetbox price', () => {
    const quote = calculateBookingQuote({ seats: ['I1', 'I2'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS });
    expect(quote.seatTotal).toBe(190000);
    expect(quote.seatItems.every((seat) => seat.price === 95000)).toBe(true);
  });

  it('enforces flexible 20-100 Stars redemption range', () => {
    expect(() => calculateBookingQuote({ seats: ['E5', 'E6'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, useStars: 10, availableStars: 50, isAuthenticated: true })).toThrow(/từ 20 đến 100/);
    expect(() => calculateBookingQuote({ seats: ['E5', 'E6'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, useStars: 120, availableStars: 150, isAuthenticated: true })).toThrow(/từ 20 đến 100/);
    const quote = calculateBookingQuote({ seats: ['E5', 'E6'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, useStars: 50, availableStars: 80, isAuthenticated: true });
    expect(quote.starsUsed).toBe(50);
    expect(quote.starsDiscount).toBe(50000);
    expect(quote.totalAmount).toBe(140000);
  });

  it('rejects Stars redemption when unauthenticated or insufficient balance', () => {
    expect(() => calculateBookingQuote({ seats: ['E5'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, useStars: 20, availableStars: 20, isAuthenticated: false })).toThrow(/đăng nhập/);
    expect(() => calculateBookingQuote({ seats: ['E5'], seatPrices: SEAT_PRICES, requestedCombos: [], comboCatalog: COMBOS, useStars: 40, availableStars: 20, isAuthenticated: true })).toThrow(/không đủ/);
  });
});
