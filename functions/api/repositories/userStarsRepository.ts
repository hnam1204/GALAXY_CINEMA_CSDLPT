import { queryFirst } from '../lib/db';

export async function getUserStarsBalance(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ balance: number }>(
    db,
    'SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ?',
    userId,
  );
  return Math.max(0, Number(row?.balance ?? 0));
}

export async function getAvailableStarsBalance(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ balance: number }>(
    db,
    `SELECT COALESCE((SELECT SUM(delta) FROM stars_ledger WHERE user_id = ?), 0)
       - COALESCE((SELECT SUM(stars_used) FROM bookings
                   WHERE user_id = ? AND status = 'PENDING'
                     AND expires_at > datetime('now')), 0) AS balance`,
    userId,
    userId,
  );
  return Math.max(0, Number(row?.balance ?? 0));
}


export async function getUserEarnedStars(db: D1Database, userId: string): Promise<number> {
  const row = await queryFirst<{ earned: number }>(db, 'SELECT COALESCE(SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END), 0) AS earned FROM stars_ledger WHERE user_id = ?', userId);
  return Math.max(0, Number(row?.earned ?? 0));
}
