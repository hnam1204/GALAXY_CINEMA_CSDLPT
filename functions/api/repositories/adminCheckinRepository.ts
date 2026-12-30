import { queryAll, queryFirst } from '../lib/db';
import type { CheckinBookingInfo } from './adminTypes';

export async function findBookingForCheckin(db: D1Database, bookingCode: string): Promise<CheckinBookingInfo | null> {
  const row = await queryFirst<{
    id: string;
    booking_code: string;
    status: string;
    checked_in_at: string | null;
    movie_name: string;
    cinema_name: string;
    room_name: string;
    show_date: string;
    show_time: string;
    format: string;
    total_amount: number;
  }>(db, `SELECT b.id, b.booking_code, b.status, b.checked_in_at, m.name AS movie_name,
    c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.total_amount
    FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
    INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id
    WHERE upper(b.booking_code) = upper(?) LIMIT 1`, bookingCode);
  if (!row) return null;
  const seatRows = await queryAll<{ seat_code: string }>(db, 'SELECT seat_code FROM booking_seats WHERE booking_id = ?', row.id);
  return {
    id: row.id,
    bookingCode: row.booking_code,
    status: row.status,
    checkedInAt: row.checked_in_at,
    movieName: row.movie_name,
    cinemaName: row.cinema_name,
    roomName: row.room_name,
    showDate: row.show_date,
    showTime: row.show_time,
    format: row.format,
    seats: seatRows.map((seat) => seat.seat_code),
    totalAmount: row.total_amount,
  };
}

export async function markBookingCheckedIn(
  db: D1Database,
  bookingId: string,
  staffUserId: string,
  note: string | null,
): Promise<string | null> {
  const result = await db.prepare(
    `UPDATE bookings SET checked_in_at = datetime('now'), checked_in_by = ?, checkin_note = ?
     WHERE id = ? AND status = 'PAID' AND checked_in_at IS NULL`,
  ).bind(staffUserId, note, bookingId).run();
  if (Number(result.meta.changes ?? 0) !== 1) return null;
  const row = await queryFirst<{ checked_in_at: string }>(db, 'SELECT checked_in_at FROM bookings WHERE id = ? LIMIT 1', bookingId);
  return row?.checked_in_at ?? null;
}
