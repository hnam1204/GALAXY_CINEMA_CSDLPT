import type { Hono } from 'hono';
import { queryAll, queryFirst, type AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import { cleanupExpiredSeats } from '../repositories/seatHoldRepository';
import { assertBookingAccess, paymentDetails } from './bookingRouteShared';

function isActiveExpiry(value: string | null): boolean {
  return Boolean(value && value > new Date().toISOString().replace('T', ' ').slice(0, 19));
}

export function registerBookingReadRoutes(app: Hono<AppEnv>) {
  app.get('/bookings/:code/status', requireAuth, async (context) => {
    await cleanupExpiredSeats(context.env.DB);
    const row = await queryFirst<{ booking_code: string; user_id: string | null; status: string; expires_at: string | null; qr_token: string | null }>(
      context.env.DB,
      'SELECT booking_code, user_id, status, expires_at, qr_token FROM bookings WHERE booking_code = ? LIMIT 1',
      context.req.param('code'),
    );
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    assertBookingAccess(row.user_id, user);
    return success(context, {
      bookingCode: row.booking_code, status: row.status, expiresAt: row.expires_at,
      qrToken: row.status === 'PAID' ? row.qr_token : null,
    });
  });

  app.get('/bookings/:code', requireAuth, async (context) => {
    await cleanupExpiredSeats(context.env.DB);
    const row = await queryFirst<{
      id: string; booking_code: string; user_id: string | null; showtime_id: string; movie_slug: string;
      cinema_id: string; movie_name: string; movie_poster: string;
      cinema_name: string; show_date: string; show_time: string; format: string; total_amount: number;
      status: string; qr_token: string | null; expires_at: string | null; created_at: string;
    }>(context.env.DB, `SELECT b.id, b.booking_code, b.user_id, b.showtime_id, m.slug AS movie_slug,
      s.cinema_id, m.name AS movie_name, m.image_portrait AS movie_poster,
      c.name AS cinema_name, s.show_date, s.show_time, s.format, b.total_amount, b.status, b.qr_token,
      b.expires_at, b.created_at FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
      INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id
      WHERE b.booking_code = ? LIMIT 1`, context.req.param('code'));
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    assertBookingAccess(row.user_id, user);
    const [seats, combos] = await Promise.all([
      queryAll<{ seat_code: string }>(context.env.DB, 'SELECT seat_code FROM booking_seats WHERE booking_id = ?', row.id),
      queryAll<{ name: string; quantity: number }>(context.env.DB, `SELECT cb.name, bc.quantity FROM booking_combos bc
        INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id = ?`, row.id),
    ]);
    const activePending = row.status === 'PENDING' && isActiveExpiry(row.expires_at);
    return success(context, {
      bookingCode: row.booking_code, showtimeId: row.showtime_id, movieSlug: row.movie_slug,
      cinemaId: row.cinema_id, movieName: row.movie_name, moviePoster: row.movie_poster,
      cinemaName: row.cinema_name, date: row.show_date, time: row.show_time, format: row.format,
      seats: seats.map((seat) => seat.seat_code), combos: combos.map((combo) => `${combo.quantity}x ${combo.name}`),
      totalAmount: row.total_amount, status: row.status, qrToken: row.status === 'PAID' ? row.qr_token : null,
      expiresAt: row.expires_at, payment: activePending ? paymentDetails(context.env, row.booking_code, row.total_amount) : null,
      createdAt: row.created_at,
    });
  });
}
