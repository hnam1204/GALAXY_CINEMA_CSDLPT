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
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', datetime('now', '+8 minutes'))`,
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
      ),
    ...quote.seatItems.map((s) =>
      db
        .prepare(
          `INSERT INTO booking_seats (id, booking_id, showtime_id, seat_code, seat_type, price)
           VALUES (?, ?, ?,
             (SELECT seat_code FROM seat_holds
              WHERE showtime_id = ? AND hold_token = ? AND user_id = ?
                AND seat_code = ? AND expires_at > datetime('now')),
             ?, ?)`,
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
          s.price,
        ),
    ),
    ...quote.comboItems.map((c) =>
      db
        .prepare(
          'INSERT INTO booking_combos (id, booking_id, combo_id, quantity, unit_price) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(crypto.randomUUID(), input.id, c.comboId, c.quantity, c.unitPrice),
    ),
    db
      .prepare('DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ? AND user_id = ?')
      .bind(input.showtimeId, input.holdToken, input.userId),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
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
