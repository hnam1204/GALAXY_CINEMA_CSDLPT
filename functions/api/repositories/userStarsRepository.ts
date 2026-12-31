import { queryFirst } from '../lib/db';
import { getVnYearRangeUtc } from '../lib/loyaltyPolicy';

export async function getUserStarsBalance(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ balance: number }>(
    db,
    `SELECT COALESCE(SUM(delta), 0) AS balance
     FROM stars_ledger
     WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))`,
    userId,
  );
  return Math.max(0, Number(row?.balance ?? 0));
}

export async function getAvailableStarsBalance(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ balance: number }>(
    db,
    `SELECT COALESCE((SELECT SUM(delta) FROM stars_ledger
                      WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))), 0)
       - COALESCE((SELECT SUM(stars_used) FROM bookings
                   WHERE user_id = ? AND status = 'PENDING'
                     AND expires_at > datetime('now')), 0) AS balance`,
    userId,
    userId,
  );
  return Math.max(0, Number(row?.balance ?? 0));
}

export async function getUserAnnualSpend(db: D1Database, userId: string): Promise<number> {
  const { startUtc, endUtc } = getVnYearRangeUtc();
  const row = await queryFirst<{ total: number }>(
    db,
    `SELECT COALESCE(SUM(total_amount), 0) AS total
     FROM bookings
     WHERE user_id = ? AND status = 'PAID' AND COALESCE(paid_at, created_at) >= ? AND COALESCE(paid_at, created_at) < ?`,
    userId,
    startUtc,
    endUtc,
  );
  return Math.max(0, Number(row?.total ?? 0));
}
