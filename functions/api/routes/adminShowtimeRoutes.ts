import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { createAdminShowtimesBatch } from '../repositories/adminShowtimeBatchRepository';
import { getAdminShowtimeSeatMap } from '../repositories/adminRoomSeatMapRepository';
import { listAdminShowtimes, updateAdminShowtimeStatus } from '../repositories/adminShowtimeListRepository';
import { cleanupShowtimeOverlaps, scanShowtimeOverlaps } from '../repositories/adminShowtimeOverlapRepository';
import { assertShowtimeDateIsValid, getAuditActorMeta, parseJson } from './adminRouteShared';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const timeRe = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const listShowtimeQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cinemaId: z.string().trim().max(128).optional(),
  roomId: z.string().trim().max(128).optional(),
  movieId: z.string().trim().max(128).optional(),
  dateFrom: z.string().trim().regex(dateRe).optional(),
  dateTo: z.string().trim().regex(dateRe).optional(),
  status: z.enum(['ALL', 'OPEN', 'CLOSED', 'CANCELLED']).default('ALL'),
});

const batchShowtimeSchema = z.object({
  movieId: z.string().trim().min(1).max(128),
  cinemaId: z.string().trim().min(1).max(128),
  roomId: z.string().trim().min(1).max(128),
  dates: z.array(z.string().trim().regex(dateRe)).min(1).max(14),
  times: z.array(z.string().trim().regex(timeRe)).min(1).max(10),
  format: z.string().trim().min(2).max(60).default('2D Phụ Đề'),
  basePrice: z.number().int().min(10000).max(1000000).default(95000),
  vipPrice: z.number().int().min(10000).max(1000000).optional(),
  sweetboxPrice: z.number().int().min(10000).max(1000000).optional(),
  skipConflicts: z.boolean().default(true),
}).refine(
  (v) => (v.vipPrice === undefined || v.vipPrice >= v.basePrice) && (v.sweetboxPrice === undefined || v.sweetboxPrice >= v.basePrice),
  'Giá VIP và Sweetbox không được thấp hơn giá Thường',
);

const updateStatusSchema = z.object({
  status: z.enum(['OPEN', 'CLOSED', 'CANCELLED']),
  reason: z.string().trim().max(300).optional(),
});

const overlapQuerySchema = z.object({
  cinemaId: z.string().trim().max(128).optional(),
  dateFrom: z.string().trim().regex(dateRe).optional(),
  dateTo: z.string().trim().regex(dateRe).optional(),
});

const cleanupSchema = overlapQuerySchema.extend({ dryRun: z.boolean().default(true) });

function cleanQuery<T>(raw: Record<string, string>, schema: z.ZodType<T>): T {
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', 'Tham số truy vấn không hợp lệ.');
  return parsed.data;
}

export function registerAdminShowtimeRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/showtimes', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const query = cleanQuery(context.req.query(), listShowtimeQuery);
    const isAdmin = context.get('user')?.role === 'ADMIN';
    return success(context, await listAdminShowtimes(context.env.DB, query, isAdmin));
  });

  app.get('/admin/showtimes/:id/seat-map', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => (
    success(context, await getAdminShowtimeSeatMap(context.env.DB, context.req.param('id')))
  ));

  app.get('/admin/showtimes/overlaps', ...adminOnly, async (context) => {
    const query = cleanQuery(context.req.query(), overlapQuerySchema);
    const scan = await scanShowtimeOverlaps(context.env.DB, query);
    return success(context, {
      totalOverlapPairs: scan.totalOverlapPairs,
      cleanableCount: scan.cleanableCount,
      protectedCount: scan.protectedCount,
      samples: scan.samples,
    });
  });

  app.post('/admin/showtimes/cleanup-overlaps', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 30, 15);
    const body = await parseJson(context.req.raw, cleanupSchema);
    return success(context, await cleanupShowtimeOverlaps(context.env.DB, body, body.dryRun, audit));
  });

  app.post('/admin/showtimes/batch', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 30, 15);
    const body = await parseJson(context.req.raw, batchShowtimeSchema);
    for (const d of body.dates) assertShowtimeDateIsValid(d);
    return success(context, await createAdminShowtimesBatch(context.env.DB, body, audit), undefined, 201);
  });

  app.patch('/admin/showtimes/:id/status', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const body = await parseJson(context.req.raw, updateStatusSchema);
    return success(context, await updateAdminShowtimeStatus(context.env.DB, context.req.param('id'), body.status, body.reason, audit));
  });
}
