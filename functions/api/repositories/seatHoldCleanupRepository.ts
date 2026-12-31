import { queryAll } from '../lib/db';
import { SEAT_SNAPSHOT_SQL } from './bookingLifecycleRepository';

const BATCH_SIZE = 200;

async function expireBookings(db: D1Database, showtimeId?: string) {
  const scope = showtimeId ? 'AND showtime_id = ?' : '';
  const rows = await queryAll<{ id: string }>(db,
    `SELECT id FROM bookings WHERE status = 'PENDING' AND expires_at <= datetime('now') ${scope}
     ORDER BY expires_at LIMIT ?`, ...(showtimeId ? [showtimeId] : []), BATCH_SIZE);
  if (!rows.length) return 0;
  // Both writes refer to exactly the same bounded set even if another payment finishes.
  const ids = JSON.stringify(rows.map((r) => r.id));
  await db.batch([
    db.prepare(`UPDATE bookings SET status = 'EXPIRED', seat_snapshot = ${SEAT_SNAPSHOT_SQL}
      WHERE id IN (SELECT value FROM json_each(?)) AND status = 'PENDING' AND expires_at <= datetime('now')`).bind(ids),
    db.prepare(`DELETE FROM booking_seats WHERE booking_id IN (
      SELECT id FROM bookings WHERE status = 'EXPIRED' AND id IN (SELECT value FROM json_each(?))
    )`).bind(ids),
  ]);
  return rows.length;
}

// Holding a seat must not wait for the next scheduled sweep.
export async function cleanupExpiredSeats(db: D1Database, showtimeId: string): Promise<void> {
  await db.prepare("DELETE FROM seat_holds WHERE showtime_id = ? AND expires_at <= datetime('now')").bind(showtimeId).run();
  await expireBookings(db, showtimeId);
}

export async function sweepExpiredRecords(db: D1Database): Promise<void> {
  // Cap D1 work per invocation. Remaining rows are eligible on the next tick.
  for (let pass = 0; pass < 5; pass++) {
    const results = await db.batch([
      db.prepare(`DELETE FROM seat_holds WHERE rowid IN
        (SELECT rowid FROM seat_holds WHERE expires_at <= datetime('now') ORDER BY expires_at LIMIT ?)`).bind(BATCH_SIZE),
      db.prepare(`DELETE FROM auth_rate_limits WHERE rowid IN
        (SELECT rowid FROM auth_rate_limits WHERE reset_at <= datetime('now') ORDER BY reset_at LIMIT ?)`).bind(BATCH_SIZE),
      db.prepare(`DELETE FROM sessions WHERE rowid IN
        (SELECT rowid FROM sessions WHERE expires_at <= datetime('now') ORDER BY expires_at LIMIT ?)`).bind(BATCH_SIZE),
    ]);
    const expired = await expireBookings(db);
    if (expired < BATCH_SIZE && results.every((r) => r.meta.changes < BATCH_SIZE)) break;
  }
}
