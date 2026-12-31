import { describe, expect, it } from 'vitest';
import {
  calculateEarnedStars,
  G_STAR_THRESHOLD,
  getCurrentVnYearEndUtc,
  getTierPolicy,
  getVnYearRangeUtc,
  X_STAR_THRESHOLD,
} from '../loyaltyPolicy';

describe('loyaltyPolicy', () => {
  it('classifies Star, G-Star, and X-Star tiers by annual spend', () => {
    expect(getTierPolicy(0)).toEqual({ tier: 'Star', earnRate: 0.03, nextTierSpend: G_STAR_THRESHOLD });
    expect(getTierPolicy(1_999_999)).toEqual({ tier: 'Star', earnRate: 0.03, nextTierSpend: G_STAR_THRESHOLD });
    expect(getTierPolicy(2_000_000)).toEqual({ tier: 'G-Star', earnRate: 0.05, nextTierSpend: X_STAR_THRESHOLD });
    expect(getTierPolicy(3_999_999)).toEqual({ tier: 'G-Star', earnRate: 0.05, nextTierSpend: X_STAR_THRESHOLD });
    expect(getTierPolicy(4_000_000)).toEqual({ tier: 'X-Star', earnRate: 0.07, nextTierSpend: null });
  });

  it('rounds earned Stars using Galaxy rule (.1-.4 down, .5-.9 up)', () => {
    // Star (3%): 106,667 -> 3.20 -> 3; 113,333 -> 3.40 -> 3; 116,667 -> 3.50 -> 4; 130,000 -> 3.90 -> 4
    expect(calculateEarnedStars(106_667, 0)).toBe(3);
    expect(calculateEarnedStars(113_333, 0)).toBe(3);
    expect(calculateEarnedStars(116_667, 0)).toBe(4);
    expect(calculateEarnedStars(130_000, 0)).toBe(4);
    // G-Star (5%): 150,000 -> 7.50 -> 8
    expect(calculateEarnedStars(150_000, 2_500_000)).toBe(8);
    // X-Star (7%): 200,000 -> 14.00 -> 14
    expect(calculateEarnedStars(200_000, 5_000_000)).toBe(14);
  });

  it('computes VN calendar year UTC boundaries and 31/12 expiry', () => {
    const midYear = new Date('2026-06-15T05:00:00Z');
    expect(getVnYearRangeUtc(midYear)).toEqual({
      year: 2026,
      startUtc: '2025-12-31 17:00:00',
      endUtc: '2026-12-31 17:00:00',
      expiresDisplay: '31/12/2026',
    });
    expect(getCurrentVnYearEndUtc(midYear)).toBe('2026-12-31 17:00:00');
  });
});
