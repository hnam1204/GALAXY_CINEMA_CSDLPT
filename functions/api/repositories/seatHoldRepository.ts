import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';

interface ShowtimeRoomRow {
  id: string;
  rows_count: number;
  cols_count: number;
  base_price: number;
  vip_price: number;
  sweetbox_price: number;
  status: string;
}

export interface ShowtimeSeatMap {
  showtimeId: string;
  rows: string[];
  cols: number[];
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
  soldSeats: string[];
  heldSeats: string[];
  myHeldSeats: string[];
}

export async function cleanupExpiredSeats(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM seat_holds WHERE expires_at <= datetime('now')"),
    db.prepare(
      `DELETE FROM booking_seats WHERE booking_id IN (
         SELECT id FROM bookings WHERE status = 'PENDING' AND expires_at <= datetime('now')
       )`,
    ),
    db.prepare(
      "UPDATE bookings SET status = 'EXPIRED' WHERE status = 'PENDING' AND expires_at <= datetime('now')",
    ),
  ]);
}

export async function getShowtimeSeatMap(
  db: D1Database,
  showtimeId: string,
  myHoldToken?: string,
): Promise<ShowtimeSeatMap | null> {
  await cleanupExpiredSeats(db);
  const st = await queryFirst<ShowtimeRoomRow>(
    db,
    `SELECT s.id, r.rows_count, r.cols_count, s.base_price, s.vip_price, s.sweetbox_price, s.status
     FROM showtimes s INNER JOIN rooms r ON r.id = s.room_id
     WHERE s.id = ? LIMIT 1`,
    showtimeId,
  );
  if (!st || st.status !== 'OPEN') return null;

  const [soldRows, holdRows] = await Promise.all([
    queryAll<{ seat_code: string }>(
      db,
      'SELECT seat_code FROM booking_seats WHERE showtime_id = ?',
      showtimeId,
    ),
    queryAll<{ seat_code: string; hold_token: string }>(
      db,
      "SELECT seat_code, hold_token FROM seat_holds WHERE showtime_id = ? AND expires_at > datetime('now')",
      showtimeId,
    ),
  ]);

  const rows = Array.from({ length: st.rows_count }, (_, i) => String.fromCharCode(65 + i));
  const cols = Array.from({ length: st.cols_count }, (_, i) => i + 1);
  const heldSeats = holdRows
    .filter((h) => !myHoldToken || h.hold_token !== myHoldToken)
    .map((h) => h.seat_code);
  const myHeldSeats = myHoldToken
    ? holdRows.filter((h) => h.hold_token === myHoldToken).map((h) => h.seat_code)
    : [];

  return {
    showtimeId: st.id,
    rows,
    cols,
    basePrice: st.base_price,
    vipPrice: st.vip_price,
    sweetboxPrice: st.sweetbox_price,
    soldSeats: soldRows.map((r) => r.seat_code),
    heldSeats,
    myHeldSeats,
  };
}

export async function holdSeatsAtomic(
  db: D1Database,
  payload: { showtimeId: string; seats: string[]; holdToken: string; userId: string | null },
): Promise<{ holdToken: string; expiresAt: string; seats: string[] }> {
  await cleanupExpiredSeats(db);
  const placeholders = payload.seats.map(() => '?').join(', ');
  const conflict = await queryFirst<{ seat_code: string }>(
    db,
    `SELECT seat_code FROM booking_seats WHERE showtime_id = ? AND seat_code IN (${placeholders}) LIMIT 1`,
    payload.showtimeId,
    ...payload.seats,
  );
  if (conflict) {
    throw new ApiError(409, 'SEAT_UNAVAILABLE', `Ghế ${conflict.seat_code} đã được đặt`);
  }

  const statements: D1PreparedStatement[] = [
    db
      .prepare('DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ?')
      .bind(payload.showtimeId, payload.holdToken),
    ...payload.seats.map((seatCode) =>
      db
        .prepare(
          `INSERT INTO seat_holds (id, showtime_id, seat_code, hold_token, user_id, expires_at)
           VALUES (?, ?, ?, ?, ?, datetime('now', '+8 minutes'))`,
        )
        .bind(crypto.randomUUID(), payload.showtimeId, seatCode, payload.holdToken, payload.userId),
    ),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (/UNIQUE/i.test(msg)) {
      throw new ApiError(409, 'SEAT_UNAVAILABLE', 'Ghế bạn chọn đã có người khác giữ');
    }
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

export async function releaseSeatHold(
  db: D1Database,
  showtimeId: string,
  holdToken: string,
): Promise<void> {
  await db
    .prepare('DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ?')
    .bind(showtimeId, holdToken)
    .run();
}
