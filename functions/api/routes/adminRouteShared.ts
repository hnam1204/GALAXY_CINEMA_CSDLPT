import { z } from 'zod';
import type { AppContext } from '../lib/db';
import { getVnNowDate } from '../lib/time';
import { ApiError } from '../lib/response';

export interface AuditActorMeta {
  actorUserId: string;
  actorRole: 'ADMIN' | 'STAFF';
  ip: string | null;
  requestId: string | null;
}

export function getAuditActorMeta(context: AppContext): AuditActorMeta {
  const user = context.get('user');
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
  const rawIp = context.req.header('CF-Connecting-IP') || context.req.header('X-Forwarded-For')?.split(',')[0] || null;
  return {
    actorUserId: user.id,
    actorRole: user.role === 'STAFF' ? 'STAFF' : 'ADMIN',
    ip: rawIp?.trim() || null,
    requestId: context.get('requestId') ?? null,
  };
}

const dateSchema = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có dạng YYYY-MM-DD');

export const checkinSchema = z.object({
  qrToken: z.string().trim().optional(),
  bookingCode: z.string().trim().optional(),
  reason: z.string().trim().min(5).max(300).optional(),
});

export const createMovieSchema = z.object({
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2),
  age: z.string().trim().default('T13'),
  duration: z.number().int().min(30).max(300).default(120),
  startDate: dateSchema.default(() => getVnNowDate()),
  status: z.enum(['showing', 'comingSoon']).default('showing'),
  imagePortrait: z.string().url(),
  imageLandscape: z.string().url(),
  description: z.string().max(2000).default(''),
});

export const createShowtimeSchema = z.object({
  movieId: z.string().trim().min(1).max(128),
  cinemaId: z.string().trim().min(1).max(128),
  roomId: z.string().trim().min(1).max(128),
  showDate: dateSchema,
  showTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Giờ phải có dạng HH:MM'),
  format: z.string().min(2).default('2D Phụ Đề'),
  basePrice: z.number().int().positive(),
  vipPrice: z.number().int().positive(),
  sweetboxPrice: z.number().int().positive(),
});

export const createVoucherSchema = z.object({
  code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9_-]+$/),
  discountType: z.enum(['FIXED', 'PERCENT']),
  value: z.number().int().positive(),
  minOrder: z.number().int().min(0),
  maxUsage: z.number().int().min(0),
  maxDiscount: z.number().int().min(0).nullable().optional(),
  validFrom: dateSchema,
  validTo: dateSchema,
});

export const toggleVoucherSchema = z.object({ isActive: z.boolean() });
export const resolvePaymentAlertSchema = z.object({ note: z.string().trim().min(3).max(500), markRefunded: z.boolean().optional() });

export async function parseJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const rawMsg = parsed.error.issues[0]?.message || '';
    const isEnglishDefault = /^(Invalid|Expected|Required|Too |String |Number |Array )/i.test(rawMsg);
    throw new ApiError(400, 'VALIDATION_ERROR', !rawMsg || isEnglishDefault ? 'Dữ liệu đầu vào không hợp lệ.' : rawMsg);
  }
  return parsed.data;
}

export function assertShowtimeDateIsValid(showDate: string): void {
  const [year, month, day] = showDate.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.toISOString().slice(0, 10) !== showDate || showDate < getVnNowDate()) {
    throw new ApiError(400, 'INVALID_SHOWTIME_DATE', 'Ngày suất chiếu phải từ hôm nay trở đi');
  }
}

export function assertCalendarDate(dateStr: string, code = 'INVALID_VOUCHER_DATES', message = 'Ngày không hợp lệ'): void {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== dateStr) {
    throw new ApiError(400, code, message);
  }
}

export function assertVoucherDates(validFrom: string, validTo: string): void {
  assertCalendarDate(validFrom, 'INVALID_VOUCHER_DATES', 'Khoảng thời gian voucher không hợp lệ');
  assertCalendarDate(validTo, 'INVALID_VOUCHER_DATES', 'Khoảng thời gian voucher không hợp lệ');
  if (validFrom > validTo) {
    throw new ApiError(400, 'INVALID_VOUCHER_DATES', 'Khoảng thời gian voucher không hợp lệ');
  }
}
