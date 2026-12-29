import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { verifyTicketQr } from '../lib/qrSigner';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  createAdminMovie,
  createAdminShowtime,
  createAdminVoucher,
  listAdminMovies,
  listAdminVouchers,
  toggleAdminVoucher,
} from '../repositories/adminCatalogRepository';
import {
  findBookingForCheckin,
  getAdminStats,
  markBookingCheckedIn,
} from '../repositories/adminRepository';

const checkinSchema = z.object({
  qrToken: z.string().trim().optional(),
  bookingCode: z.string().trim().optional(),
});

const createMovieSchema = z.object({
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2),
  age: z.string().trim().default('T13'),
  duration: z.number().int().min(30).max(300).default(120),
  startDate: z.string().trim().default('2026-12-30'),
  status: z.enum(['showing', 'comingSoon']).default('showing'),
  imagePortrait: z.string().url(),
  imageLandscape: z.string().url(),
  description: z.string().default(''),
});

const createShowtimeSchema = z.object({
  movieId: z.string().min(1),
  cinemaId: z.string().min(1),
  roomId: z.string().optional(),
  showDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  showTime: z.string().regex(/^\d{2}:\d{2}$/),
  format: z.string().min(2).default('2D Phụ Đề'),
  basePrice: z.number().int().min(20000).default(75000),
  vipPrice: z.number().int().min(20000).default(95000),
  sweetboxPrice: z.number().int().min(40000).default(190000),
});

const createVoucherSchema = z.object({
  code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9_-]+$/),
  discountType: z.enum(['FIXED', 'PERCENT']).default('FIXED'),
  value: z.number().int().min(1),
  minOrder: z.number().int().min(0).default(0),
  maxUsage: z.number().int().min(0).default(100),
});

const toggleVoucherSchema = z.object({ isActive: z.boolean() });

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

export function registerAdminRoutes(app: Hono<AppEnv>) {
  const staffGuard = [requireAuth, requireRole(['ADMIN', 'STAFF'])] as const;
  const adminGuard = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/stats', ...staffGuard, async (context) => {
    return success(context, await getAdminStats(context.env.DB));
  });

  app.post('/admin/checkin', ...staffGuard, async (context) => {
    const input = await parseJson(context.req.raw, checkinSchema);
    let bookingCode = input.bookingCode?.toUpperCase() || '';
    if (input.qrToken) {
      const secret = context.env.JWT_SECRET || context.env.SEPAY_WEBHOOK_SECRET || '';
      const verified = await verifyTicketQr(input.qrToken, secret);
      if (!verified) {
        throw new ApiError(400, 'INVALID_QR', 'Mã QR không hợp lệ hoặc đã bị giả mạo');
      }
      bookingCode = verified.bookingCode;
    }
    if (!bookingCode) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Vui lòng cung cấp qrToken hoặc bookingCode');
    }

    const booking = await findBookingForCheckin(context.env.DB, bookingCode);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy vé');
    if (booking.status !== 'PAID') {
      throw new ApiError(400, 'TICKET_NOT_PAID', `Vé chưa thanh toán (trạng thái: ${booking.status})`);
    }
    if (booking.checkedInAt) {
      throw new ApiError(409, 'ALREADY_CHECKED_IN', `Vé đã được soát lúc ${booking.checkedInAt}`);
    }

    const staff = context.get('user');
    const checkedInAt = await markBookingCheckedIn(context.env.DB, booking.id, staff?.id || 'staff');
    return success(context, { ...booking, checkedInAt });
  });

  app.get('/admin/movies', ...adminGuard, async (context) =>
    success(context, await listAdminMovies(context.env.DB)),
  );
  app.post('/admin/movies', ...adminGuard, async (context) => {
    const data = await parseJson(context.req.raw, createMovieSchema);
    return success(context, await createAdminMovie(context.env.DB, data), undefined, 201);
  });
  app.post('/admin/showtimes', ...adminGuard, async (context) => {
    const data = await parseJson(context.req.raw, createShowtimeSchema);
    return success(context, await createAdminShowtime(context.env.DB, data), undefined, 201);
  });
  app.get('/admin/vouchers', ...adminGuard, async (context) =>
    success(context, await listAdminVouchers(context.env.DB)),
  );
  app.post('/admin/vouchers', ...adminGuard, async (context) => {
    const data = await parseJson(context.req.raw, createVoucherSchema);
    return success(context, await createAdminVoucher(context.env.DB, data), undefined, 201);
  });
  app.patch('/admin/vouchers/:code', ...adminGuard, async (context) => {
    const data = await parseJson(context.req.raw, toggleVoucherSchema);
    return success(
      context,
      await toggleAdminVoucher(context.env.DB, context.req.param('code'), data.isActive),
    );
  });
}
