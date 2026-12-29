import type { Hono } from 'hono';
import { z } from 'zod';
import { calculateBookingQuote } from '../lib/bookingPricing';
import { queryAll, queryFirst, type AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { optionalAuth } from '../middleware/auth';
import {
  assertValidHold,
  createPendingBookingAtomic,
  findVoucherByCode,
  loadActiveCombos,
  loadShowtimePrices,
} from '../repositories/bookingRepository';
import { cleanupExpiredSeats } from '../repositories/seatHoldRepository';
import { getUserStarsBalance } from '../repositories/userRepository';

const comboInputSchema = z.object({
  comboId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
});

const quoteSchema = z.object({
  showtimeId: z.string().min(1),
  seats: z.array(z.string().regex(/^[A-Z]\d{1,2}$/)).min(1).max(8),
  combos: z.array(comboInputSchema).default([]),
  voucherCode: z.string().trim().optional(),
  useStars: z.number().int().min(0).max(500).optional(),
});

const createBookingSchema = quoteSchema.extend({
  holdToken: z.string().trim().min(8).max(128),
  paymentMethod: z.enum(['sepay', 'momo', 'shopeepay', 'zalopay', 'vnpay']).default('sepay'),
});

function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'GLX' + Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function parseJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
  }
  return parsed.data;
}

export function registerBookingRoutes(app: Hono<AppEnv>) {
  app.post('/bookings/quote', optionalAuth, async (context) => {
    const input = await parseJson(context.req.raw, quoteSchema);
    const prices = await loadShowtimePrices(context.env.DB, input.showtimeId);
    if (!prices) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
    const user = context.get('user');
    const [comboCatalog, voucher, balance] = await Promise.all([
      loadActiveCombos(context.env.DB),
      input.voucherCode ? findVoucherByCode(context.env.DB, input.voucherCode) : Promise.resolve(null),
      user ? getUserStarsBalance(context.env.DB, user.id) : Promise.resolve(0),
    ]);
    const quote = calculateBookingQuote({
      seats: [...new Set(input.seats)],
      seatPrices: prices,
      requestedCombos: input.combos,
      comboCatalog,
      voucher,
      voucherRequested: Boolean(input.voucherCode),
      useStars: input.useStars,
      availableStars: balance,
      isAuthenticated: Boolean(user),
    });
    return success(context, quote);
  });

  app.post('/bookings', optionalAuth, async (context) => {
    const input = await parseJson(context.req.raw, createBookingSchema);
    const seats = [...new Set(input.seats)];
    await assertValidHold(context.env.DB, input.showtimeId, input.holdToken, seats);
    const prices = await loadShowtimePrices(context.env.DB, input.showtimeId);
    if (!prices) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');

    const user = context.get('user');
    const [comboCatalog, voucher, balance] = await Promise.all([
      loadActiveCombos(context.env.DB),
      input.voucherCode ? findVoucherByCode(context.env.DB, input.voucherCode) : Promise.resolve(null),
      user ? getUserStarsBalance(context.env.DB, user.id) : Promise.resolve(0),
    ]);
    const quote = calculateBookingQuote({
      seats,
      seatPrices: prices,
      requestedCombos: input.combos,
      comboCatalog,
      voucher,
      voucherRequested: Boolean(input.voucherCode),
      useStars: input.useStars,
      availableStars: balance,
      isAuthenticated: Boolean(user),
    });

    const bookingId = crypto.randomUUID();
    const bookingCode = generateBookingCode();
    const { expiresAt } = await createPendingBookingAtomic(context.env.DB, {
      id: bookingId,
      bookingCode,
      userId: user?.id ?? null,
      showtimeId: input.showtimeId,
      holdToken: input.holdToken,
      paymentMethod: input.paymentMethod,
      quote,
    });

    const bankCode = context.env.SEPAY_BANK_CODE || 'VCB';
    const accountNo = context.env.SEPAY_ACCOUNT_NO || '0000000000';
    const accountName = context.env.SEPAY_ACCOUNT_NAME || 'GALAXY CINEMA';
    const qrImageUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(accountNo)}&bank=${encodeURIComponent(bankCode)}&amount=${quote.totalAmount}&des=${encodeURIComponent(bookingCode)}`;

    return success(
      context,
      {
        bookingCode,
        status: 'PENDING',
        totalAmount: quote.totalAmount,
        expiresAt,
        payment: { bankCode, accountNo, accountName, transferContent: bookingCode, qrImageUrl },
      },
      undefined,
      201,
    );
  });

  app.get('/bookings/:code/status', async (context) => {
    await cleanupExpiredSeats(context.env.DB);
    const row = await queryFirst<{
      booking_code: string;
      status: string;
      expires_at: string | null;
      qr_token: string | null;
      created_at: string;
    }>(
      context.env.DB,
      'SELECT booking_code, status, expires_at, qr_token, created_at FROM bookings WHERE booking_code = ? LIMIT 1',
      context.req.param('code'),
    );
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    return success(context, {
      bookingCode: row.booking_code,
      status: row.status,
      expiresAt: row.expires_at,
      qrToken: row.status === 'PAID' ? row.qr_token : null,
    });
  });

  app.get('/bookings/:code', async (context) => {
    await cleanupExpiredSeats(context.env.DB);
    const row = await queryFirst<{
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
    }>(
      context.env.DB,
      `SELECT b.id, b.booking_code, m.name AS movie_name, m.image_portrait AS movie_poster,
              c.name AS cinema_name, s.show_date, s.show_time, s.format,
              b.total_amount, b.status, b.qr_token, b.created_at
       FROM bookings b
       INNER JOIN showtimes s ON s.id = b.showtime_id
       INNER JOIN movies m ON m.id = s.movie_id
       INNER JOIN cinemas c ON c.id = s.cinema_id
       WHERE b.booking_code = ? LIMIT 1`,
      context.req.param('code'),
    );
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const [seats, combos] = await Promise.all([
      queryAll<{ seat_code: string }>(
        context.env.DB,
        'SELECT seat_code FROM booking_seats WHERE booking_id = ?',
        row.id,
      ),
      queryAll<{ name: string; quantity: number }>(
        context.env.DB,
        `SELECT cb.name, bc.quantity FROM booking_combos bc
         INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id = ?`,
        row.id,
      ),
    ]);
    return success(context, {
      bookingCode: row.booking_code,
      movieName: row.movie_name,
      moviePoster: row.movie_poster,
      cinemaName: row.cinema_name,
      date: row.show_date,
      time: row.show_time,
      format: row.format,
      seats: seats.map((s) => s.seat_code),
      combos: combos.map((c) => `${c.quantity}x ${c.name}`),
      totalAmount: row.total_amount,
      status: row.status,
      qrToken: row.status === 'PAID' ? row.qr_token : null,
      createdAt: row.created_at,
    });
  });
}
