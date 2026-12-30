import type { VoucherRecord } from '../bookingPricing';

export const SEAT_PRICES = { basePrice: 75000, vipPrice: 95000, sweetboxPrice: 190000 };
export const COMBOS = [
  { id: 'combo-1-big', name: 'iCombo 1 Big', price: 89000 },
  { id: 'combo-2-big', name: 'iCombo 2 Big', price: 109000 },
];
export const ACTIVE_VOUCHER: VoucherRecord = {
  code: 'GALAXY20', discount_type: 'FIXED', value: 20000, min_order: 100000,
  max_usage: 100, used_count: 5, valid_from: '2026-01-01T00:00:00Z',
  valid_to: '2027-12-31T23:59:59Z', is_active: 1,
};
