import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { getVnNowDate } from '../lib/time';
import { requireAuth, requireRole } from '../middleware/auth';
import { listAdminMovies } from '../repositories/adminCatalogRepository';
import {
  createAdminMovieFull,
  listAdminMoviesPaginated,
  normalizeMovieStatus,
  updateAdminMovie,
} from '../repositories/adminMovieRepository';
import { getAuditActorMeta, parseJson } from './adminRouteShared';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const statusEnum = z.enum(['showing', 'comingSoon', 'coming_soon', 'ended']);
const imgPath = z.string().trim().min(1).max(500).refine((v) => v.startsWith('/') || /^https?:\/\//i.test(v), 'Đường dẫn ảnh không hợp lệ');
const trailerUrl = z.string().trim().max(300).refine((v) => v === '' || /^https?:\/\//i.test(v), 'URL trailer phải bắt đầu bằng http:// hoặc https://');

const strList = z.array(z.string().trim().min(1).max(80)).max(20);
const createMovieFullSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang'),
  name: z.string().trim().min(2).max(180),
  age: z.string().trim().min(1).max(12).optional(),
  ageRating: z.string().trim().min(1).max(12).optional(),
  duration: z.number().int().min(30).max(300).default(120),
  startDate: z.string().trim().regex(dateRe).default(() => getVnNowDate()),
  status: statusEnum.default('showing'),
  isFeatured: z.boolean().default(false),
  isImax: z.boolean().default(false),
  country: z.string().trim().max(80).default(''),
  directors: strList.default([]),
  actors: strList.default([]),
  categories: strList.default([]),
  producers: strList.default([]),
  imagePortrait: imgPath.default('/fallback-poster.svg'),
  imageLandscape: imgPath.default('/fallback-banner.svg'),
  trailer: trailerUrl.default(''),
  description: z.string().max(2000).default(''),
});

const updateMovieSchema = z.object({
  name: z.string().trim().min(2).max(180).optional(),
  age: z.string().trim().min(1).max(12).optional(),
  ageRating: z.string().trim().min(1).max(12).optional(),
  duration: z.number().int().min(30).max(300).optional(),
  startDate: z.string().trim().regex(dateRe).optional(),
  status: statusEnum.optional(),
  isFeatured: z.boolean().optional(),
  isImax: z.boolean().optional(),
  country: z.string().trim().max(80).optional(),
  directors: strList.optional(),
  actors: strList.optional(),
  categories: strList.optional(),
  producers: strList.optional(),
  imagePortrait: imgPath.optional(),
  imageLandscape: imgPath.optional(),
  trailer: trailerUrl.optional(),
  description: z.string().max(2000).optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['ALL', 'showing', 'comingSoon', 'coming_soon', 'ended']).default('ALL'),
  isFeatured: z.enum(['true', 'false', '1', '0']).optional(),
  q: z.string().trim().max(120).optional(),
});

export function registerAdminMovieRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/movies', ...adminOnly, async (context) => {
    const raw = context.req.query();
    const hasFilter = ['page', 'limit', 'status', 'isFeatured', 'q'].some((k) => raw[k] !== undefined && raw[k].trim() !== '');
    if (!hasFilter) return success(context, await listAdminMovies(context.env.DB));
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
    const parsed = listQuerySchema.safeParse(cleaned);
    if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', 'Tham số truy vấn không hợp lệ.');
    const isFeatured = parsed.data.isFeatured === undefined ? undefined : parsed.data.isFeatured === 'true' || parsed.data.isFeatured === '1';
    return success(context, await listAdminMoviesPaginated(context.env.DB, {
      page: parsed.data.page, limit: parsed.data.limit, status: parsed.data.status, isFeatured, q: parsed.data.q,
    }));
  });

  app.post('/admin/movies', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, createMovieFullSchema);
    const status = normalizeMovieStatus(input.status) ?? 'showing';
    return success(context, await createAdminMovieFull(context.env.DB, {
      ...input, age: input.ageRating || input.age || 'T13', status,
    }, audit), undefined, 201);
  });

  app.patch('/admin/movies/:id', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, updateMovieSchema);
    const status = input.status ? normalizeMovieStatus(input.status) : undefined;
    return success(context, await updateAdminMovie(context.env.DB, context.req.param('id'), {
      ...input, age: input.ageRating ?? input.age, status,
    }, audit));
  });
}
