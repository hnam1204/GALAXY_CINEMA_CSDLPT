import { queryAll } from '../lib/db';

interface BookingRow {
  id: string;
  booking_code: string;
  movie_name: string;
  movie_poster: string;
  cinema_name: string;
  show_date: string;
  show_time: string;
  format: string;
  total_amount: number;
  status: string;
  qr_token: string | null;
  created_at: string;
}

export interface MemberTicket {
  id: string;
  bookingCode: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  combos: string[];
  totalAmount: number;
  status: string;
  qrToken: string | null;
  createdAt: string;
}

export interface StarsLedgerEntry {
  id: string;
  bookingId: string | null;
  delta: number;
  type: 'EARN' | 'REDEEM' | 'REFUND';
  idempotencyKey: string;
  createdAt: string;
}

export async function getUserTickets(db: D1Database, userId: string): Promise<MemberTicket[]> {
  const bookings = await queryAll<BookingRow>(
    db,
    `SELECT b.id, b.booking_code, m.name AS movie_name, m.image_portrait AS movie_poster,
            c.name AS cinema_name, s.show_date, s.show_time, s.format,
            b.total_amount, b.status, b.qr_token, b.created_at
     FROM bookings b
     INNER JOIN showtimes s ON s.id = b.showtime_id
     INNER JOIN movies m ON m.id = s.movie_id
     INNER JOIN cinemas c ON c.id = s.cinema_id
     WHERE b.user_id = ? ORDER BY b.created_at DESC`,
    userId,
  );
  if (bookings.length === 0) return [];

  const placeholders = bookings.map(() => '?').join(', ');
  const ids = bookings.map((b) => b.id);
  const [seats, combos] = await Promise.all([
    queryAll<{ booking_id: string; seat_code: string }>(
      db,
      `SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (${placeholders})`,
      ...ids,
    ),
    queryAll<{ booking_id: string; name: string; quantity: number }>(
      db,
      `SELECT bc.booking_id, cb.name, bc.quantity FROM booking_combos bc
       INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id IN (${placeholders})`,
      ...ids,
    ),
  ]);

  return bookings.map((b) => ({
    id: b.id,
    bookingCode: b.booking_code,
    movieName: b.movie_name,
    moviePoster: b.movie_poster,
    cinemaName: b.cinema_name,
    date: b.show_date,
    time: b.show_time,
    format: b.format,
    seats: seats.filter((s) => s.booking_id === b.id).map((s) => s.seat_code),
    combos: combos.filter((c) => c.booking_id === b.id).map((c) => `${c.quantity}x ${c.name}`),
    totalAmount: b.total_amount,
    status: b.status,
    qrToken: b.qr_token,
    createdAt: b.created_at,
  }));
}

export async function getUserStarsHistory(db: D1Database, userId: string): Promise<StarsLedgerEntry[]> {
  const rows = await queryAll<{
    id: string;
    booking_id: string | null;
    delta: number;
    type: 'EARN' | 'REDEEM' | 'REFUND';
    idempotency_key: string;
    created_at: string;
  }>(
    db,
    `SELECT id, booking_id, delta, type, idempotency_key, created_at
     FROM stars_ledger WHERE user_id = ? ORDER BY created_at DESC, rowid DESC`,
    userId,
  );
  return rows.map((r) => ({
    id: r.id,
    bookingId: r.booking_id,
    delta: r.delta,
    type: r.type,
    idempotencyKey: r.idempotency_key,
    createdAt: r.created_at,
  }));
}

export async function addStarsLedgerEntry(
  db: D1Database,
  payload: { id: string; userId: string; bookingId?: string | null; delta: number; type: 'EARN' | 'REDEEM' | 'REFUND'; idempotencyKey: string },
): Promise<void> {
  await db
    .prepare(
      `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(payload.id, payload.userId, payload.bookingId ?? null, payload.delta, payload.type, payload.idempotencyKey)
    .run();
}
