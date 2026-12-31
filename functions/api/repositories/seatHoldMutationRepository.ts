import { queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { cleanupExpiredSeats } from './seatHoldCleanupRepository';

export async function holdSeatsAtomic(
  db: D1Database,
  payload: { showtimeId: string; seats: string[]; holdToken: string; userId: string | null },
): Promise<{ holdToken: string; expiresAt: string; seats: string[] }> {
  await cleanupExpiredSeats(db);
  const placeholders = payload.seats.map(() => '?').join(', ');
  const conflict = await queryFirst<{ seat_code: string }>(
    db,
    `SELECT bs.seat_code FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
     WHERE bs.showtime_id = ? AND bs.seat_code IN (${placeholders})
       AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now'))) LIMIT 1`,
    payload.showtimeId,
    ...payload.seats,
  );
  if (conflict) throw new ApiError(409, 'SEAT_UNAVAILABLE', `Ghế ${conflict.seat_code} đã được đặt`);

  const existingHold = payload.userId
    ? await queryFirst<{ expires_at: string }>(
        db,
        "SELECT expires_at FROM seat_holds WHERE showtime_id = ? AND user_id = ? AND expires_at > datetime('now') LIMIT 1",
        payload.showtimeId,
        payload.userId,
      )
    : null;

  const statements: D1PreparedStatement[] = [
    db.prepare('DELETE FROM seat_holds WHERE user_id = ?').bind(payload.userId),
    ...payload.seats.map((seatCode) =>
      existingHold?.expires_at
        ? db.prepare(
            `INSERT INTO seat_holds (id, showtime_id, seat_code, hold_token, user_id, expires_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
          ).bind(crypto.randomUUID(), payload.showtimeId, seatCode, payload.holdToken, payload.userId, existingHold.expires_at)
        : db.prepare(
            `INSERT INTO seat_holds (id, showtime_id, seat_code, hold_token, user_id, expires_at)
             VALUES (?, ?, ?, ?, ?, datetime('now', '+8 minutes'))`,
          ).bind(crypto.randomUUID(), payload.showtimeId, seatCode, payload.holdToken, payload.userId),
    ),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (/UNIQUE/i.test(msg)) throw new ApiError(409, 'SEAT_UNAVAILABLE', 'Ghế bạn chọn đã có người khác giữ');
    throw error;
  }
  const row = await queryFirst<{ expires_at: string }>(
    db,
    'SELECT expires_at FROM seat_holds WHERE showtime_id = ? AND hold_token = ? LIMIT 1',
    payload.showtimeId,
    payload.holdToken,
  );
  return {
    holdToken: payload.holdToken,
    expiresAt: row?.expires_at ?? new Date(Date.now() + 8 * 60_000).toISOString(),
    seats: payload.seats,
  };
}

export async function releaseSeatHold(db: D1Database, showtimeId: string, holdToken: string, userId: string): Promise<boolean> {
  const result = await db.prepare(
    'DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ? AND user_id = ?',
  ).bind(showtimeId, holdToken, userId).run();
  return Number(result.meta.changes ?? 0) > 0;
}
