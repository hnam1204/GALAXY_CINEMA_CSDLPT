import { findActivePendingBooking, throwActivePendingBooking } from './bookingLifecycleRepository';
import { getAvailableStarsBalance } from './userStarsRepository';
import { queryFirst } from '../lib/db';
import type { BookingQuote } from '../lib/bookingPricing';
import { ApiError } from '../lib/response';

export async function createPendingBookingAtomic(
  db: D1Database,
  input: {
    id: string;
    bookingCode: string;
    userId: string;
    showtimeId: string;
    holdToken: string;
    paymentMethod: string;
    quote: BookingQuote;
  },
): Promise<{ expiresAt: string }> {
  const { quote } = input;
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO bookings (
           id, booking_code, user_id, showtime_id, subtotal, voucher_code, voucher_discount,
           stars_used, stars_discount, total_amount, payment_method, status, expires_at
         ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', datetime('now', '+8 minutes')
           WHERE EXISTS (SELECT 1 FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id
             WHERE s.id = ? AND s.status = 'OPEN' AND m.status = 'showing' AND m.is_ended = 0 AND c.is_active = 1)
           AND NOT EXISTS (SELECT 1 FROM bookings
             WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now'))
           AND (? = 0 OR ? <= (SELECT COALESCE(SUM(delta), 0) FROM stars_ledger
             WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))))
           AND (? IS NULL OR EXISTS (
             SELECT 1 FROM vouchers v WHERE v.code = ? AND v.is_active = 1
               AND (v.owner_user_id IS NULL OR v.owner_user_id = ?)
               AND (v.max_usage = 0 OR v.max_usage IS NULL OR v.used_count +
                 (SELECT COUNT(*) FROM bookings WHERE voucher_code = v.code
                   AND status = 'PENDING' AND expires_at > datetime('now')) < v.max_usage)
               AND NOT EXISTS (SELECT 1 FROM bookings WHERE user_id = ? AND voucher_code = v.code AND status = 'PAID')
           ))`,
      )
      .bind(
        input.id,
        input.bookingCode,
        input.userId,
        input.showtimeId,
        quote.subtotal,
        quote.voucherCode,
        quote.voucherDiscount,
        quote.starsUsed,
        quote.starsDiscount,
        quote.totalAmount,
        input.paymentMethod,
        input.showtimeId,
        input.userId, quote.starsUsed, quote.starsUsed, input.userId,
        quote.voucherCode, quote.voucherCode, input.userId, input.userId,
      ),
    ...quote.seatItems.map((s) =>
      db
        .prepare(
          `INSERT INTO booking_seats (id, booking_id, showtime_id, seat_code, seat_type, price)
           SELECT ?, ?, ?,
             (SELECT seat_code FROM seat_holds
              WHERE showtime_id = ? AND hold_token = ? AND user_id = ?
                AND seat_code = ? AND expires_at > datetime('now')),
             ?, ? WHERE EXISTS (SELECT 1 FROM bookings WHERE id = ?)`,
        )
        .bind(
          crypto.randomUUID(),
          input.id,
          input.showtimeId,
          input.showtimeId,
          input.holdToken,
          input.userId,
          s.seatCode,
          s.seatType,
          s.price, input.id,
        ),
    ),
    ...quote.comboItems.map((c) =>
      db
        .prepare(
          'INSERT INTO booking_combos (id, booking_id, combo_id, quantity, unit_price) SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM bookings WHERE id = ?)',
        )
        .bind(crypto.randomUUID(), input.id, c.comboId, c.quantity, c.unitPrice, input.id),
    ),
    db
      .prepare('DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ? AND user_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE id = ?)')
      .bind(input.showtimeId, input.holdToken, input.userId, input.id),
  ];

  try {
    const [created] = await db.batch(statements);
    if (created.meta.changes !== 1) {
      const pending = await findActivePendingBooking(db, input.userId);
      if (pending) throwActivePendingBooking(pending);
      if (quote.starsUsed > await getAvailableStarsBalance(db, input.userId)) {
        throw new ApiError(409, 'INSUFFICIENT_STARS', 'Số dư Stars đã thay đổi');
      }
      throw new ApiError(409, 'INVALID_VOUCHER', 'Mã ưu đãi không còn khả dụng');
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const msg = error instanceof Error ? error.message : '';
    if (/UNIQUE/i.test(msg)) {
      throw new ApiError(409, 'SEAT_UNAVAILABLE', 'Ghế bạn chọn đã có người đặt');
    }
    if (/NOT NULL|seat_code/i.test(msg)) {
      throw new ApiError(409, 'SEAT_HOLD_EXPIRED', 'Phiên giữ ghế đã hết hạn hoặc không thuộc tài khoản hiện tại');
    }
    throw error;
  }

  const row = await queryFirst<{ expires_at: string }>(
    db,
    'SELECT expires_at FROM bookings WHERE id = ? LIMIT 1',
    input.id,
  );
  return { expiresAt: row?.expires_at ?? new Date(Date.now() + 8 * 60_000).toISOString() };
}
