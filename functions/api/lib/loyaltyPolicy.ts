const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export type MemberTier = 'Star' | 'G-Star' | 'X-Star';

export const G_STAR_THRESHOLD = 2_000_000;
export const X_STAR_THRESHOLD = 4_000_000;
export const MIN_REDEEM_STARS = 20;
export const MAX_REDEEM_STARS = 100;

export interface TierPolicy {
  tier: MemberTier;
  earnRate: number;
  nextTierSpend: number | null;
}

export function getTierPolicy(annualSpendVnd: number): TierPolicy {
  const spend = Math.max(0, annualSpendVnd);
  if (spend >= X_STAR_THRESHOLD) {
    return { tier: 'X-Star', earnRate: 0.07, nextTierSpend: null };
  }
  if (spend >= G_STAR_THRESHOLD) {
    return { tier: 'G-Star', earnRate: 0.05, nextTierSpend: X_STAR_THRESHOLD };
  }
  return { tier: 'Star', earnRate: 0.03, nextTierSpend: G_STAR_THRESHOLD };
}

export function calculateEarnedStars(totalAmountVnd: number, annualSpendVnd: number): number {
  if (totalAmountVnd <= 0) return 0;
  const { earnRate } = getTierPolicy(annualSpendVnd);
  const rawStars = (totalAmountVnd * earnRate) / 1000;
  return Math.floor(rawStars + 0.5);
}

export function getVnYearRangeUtc(now: Date = new Date()): {
  year: number;
  startUtc: string;
  endUtc: string;
  expiresDisplay: string;
} {
  const vnYear = Number(new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 4));
  return {
    year: vnYear,
    startUtc: `${vnYear - 1}-12-31 17:00:00`,
    endUtc: `${vnYear}-12-31 16:59:59`,
    expiresDisplay: `31/12/${vnYear}`,
  };
}

export function getCurrentVnYearEndUtc(now: Date = new Date()): string {
  return getVnYearRangeUtc(now).endUtc;
}
