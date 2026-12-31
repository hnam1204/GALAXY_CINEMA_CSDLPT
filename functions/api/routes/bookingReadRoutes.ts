import type { Hono } from 'hono';
import { parseJsonArray, queryAll, queryFirst, type AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import { LIVE_STATUS_SQL } from '../repositories/bookingLifecycleRepository';
import { assertBookingReadAccess, paymentDetails } from './bookingRouteShared';

function isActiveExpiry(value: string | null): boolean {
  return Boolean(value && value > new Date().toISOString().replace('T', ' ').slice(0, 19));
}

export function registerBookingReadRoutes(app: Hono<AppEnv>) {
  app.get('/bookings/:code/status', requireAuth, async (context) => {
    const row = await queryFirst<{ booking_code: string; user_id: string | null; status: string; expires_at: string | null; qr_token: string | null }>(
      context.env.DB,
      `SELECT booking_code, user_id, ${LIVE_STATUS_SQL}, expires_at, qr_token FROM bookings b WHERE booking_code = ? LIMIT 1`,
      context.req.param('code'),
    );
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    assertBookingReadAccess(row.user_id, user);
    return success(context, {
      bookingCode: row.booking_code, status: row.status, expiresAt: row.expires_at,
      qrToken: row.status === 'PAID' ? row.qr_token : null,
    });
  });

  app.get('/bookings/:code', requireAuth, async (context) => {
    const row = await queryFirst<{
      id: string; booking_code: string; user_id: string | null; showtime_id: string; movie_slug: string;
      cinema_id: string; movie_name: string; movie_poster: string; cinema_name: string;
      cinema_address: string; room_name: string | null; show_date: string; show_time: string;
      format: string; total_amount: number; voucher_discount: number; stars_discount: number;
      stars_used: number; voucher_code: string | null; payment_method: string; checked_in_at: string | null;
      subtotal: number; seat_snapshot: string | null; status: string; qr_token: string | null; expires_at: string | null; created_at: string;
    }>(context.env.DB, `SELECT b.id, b.booking_code, b.user_id, b.showtime_id, m.slug AS movie_slug,
      s.cinema_id, m.name AS movie_name, m.image_portrait AS movie_poster, c.name AS cinema_name,
      c.address AS cinema_address, r.name AS room_name, s.show_date, s.show_time, s.format,
      b.total_amount, b.voucher_discount, b.stars_discount, b.stars_used, b.voucher_code, b.payment_method, b.checked_in_at,
      ${LIVE_STATUS_SQL}, b.subtotal, b.seat_snapshot, b.qr_token, b.expires_at, b.created_at FROM bookings b
      INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
      INNER JOIN cinemas c ON c.id = s.cinema_id LEFT JOIN rooms r ON r.id = s.room_id
      WHERE b.booking_code = ? LIMIT 1`, context.req.param('code'));
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    assertBookingReadAccess(row.user_id, user);
    const [seats, combos] = await Promise.all([
      queryAll<{ seat_code: string; seat_type: string; price: number }>(context.env.DB, 'SELECT seat_code, seat_type, price FROM booking_seats WHERE booking_id = ?', row.id),
      queryAll<{ combo_id: string; name: string; quantity: number; unit_price: number }>(context.env.DB, `SELECT bc.combo_id, cb.name, bc.quantity, bc.unit_price FROM booking_combos bc
        INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id = ?`, row.id),
    ]);
    const activePending = row.status === 'PENDING' && isActiveExpiry(row.expires_at);
    const seatCodes = seats.length ? seats.map((s) => s.seat_code) : parseJsonArray<string>(row.seat_snapshot);
    const comboTotal = combos.reduce((sum, c) => sum + c.unit_price * c.quantity, 0);
    const seatTotal = row.subtotal - comboTotal;
    return success(context, {
      bookingCode: row.booking_code, showtimeId: row.showtime_id, movieSlug: row.movie_slug,
      cinemaId: row.cinema_id, movieName: row.movie_name, moviePoster: row.movie_poster,
      cinemaName: row.cinema_name, cinemaAddress: row.cinema_address || '', roomName: row.room_name || 'Phòng chiếu',
      date: row.show_date, time: row.show_time, format: row.format,
      seats: seatCodes, seatTotal, ticketSubtotal: seatTotal,
      seatItems: seats.map((s) => ({ id: s.seat_code, seatType: s.seat_type, price: s.price })),
      combos: combos.map((c) => `${c.quantity}x ${c.name}`), comboTotal, comboSubtotal: comboTotal,
      comboItems: combos.map((c) => ({ comboId: c.combo_id, name: c.name, quantity: c.quantity, unitPrice: c.unit_price })),
      voucherDiscount: row.voucher_discount ?? 0, starsDiscount: row.stars_discount ?? 0,
      discountAmount: (row.voucher_discount ?? 0) + (row.stars_discount ?? 0), starsUsed: row.stars_used ?? 0,
      voucherCode: row.voucher_code, paymentMethod: row.payment_method, checkedInAt: row.checked_in_at,
      totalAmount: row.total_amount, status: row.status, qrToken: row.status === 'PAID' ? row.qr_token : null,
      expiresAt: row.expires_at, payment: activePending ? paymentDetails(context.env, row.booking_code, row.total_amount) : null,
      createdAt: row.created_at,
    });
  });
}
