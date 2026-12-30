import { queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';

export interface ActivePendingBooking {
  bookingCode: string;
  expiresAt: string;
}

export async function findActivePendingBooking(
  db: D1Database,
  userId: string,
): Promise<ActivePendingBooking | null> {
  return queryFirst<ActivePendingBooking>(
    db,
    `SELECT booking_code AS bookingCode, expires_at AS expiresAt
     FROM bookings
     WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now')
     ORDER BY created_at DESC LIMIT 1`,
    userId,
  );
}

export async function cancelPendingBooking(
  db: D1Database,
  bookingId: string,
): Promise<void> {
  await db.batch([
    db
      .prepare("UPDATE bookings SET status = 'CANCELLED' WHERE id = ? AND status = 'PENDING'")
      .bind(bookingId),
    db
      .prepare(
        `DELETE FROM booking_seats
         WHERE booking_id = ?
           AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'CANCELLED')`,
      )
      .bind(bookingId, bookingId),
  ]);
}

export function throwActivePendingBooking(booking: ActivePendingBooking): never {
  throw new ApiError(
    409,
    'ACTIVE_PENDING_BOOKING',
    `Bạn đang có đơn ${booking.bookingCode} chưa thanh toán. Vui lòng hủy đơn cũ trước khi đặt mới.`,
    booking,
  );
}
