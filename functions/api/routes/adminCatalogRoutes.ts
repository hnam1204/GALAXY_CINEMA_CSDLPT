import type { Hono } from 'hono';
import { z } from 'zod';
import { queryAll, type AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { createAdminShowtime, createAdminVoucher, listAdminVouchers, toggleAdminVoucher } from '../repositories/adminCatalogRepository';
import { listAdminVouchersPaginated } from '../repositories/adminCatalogVoucherRepository';
import { createAdminCombo, listAdminCombos, updateAdminCombo } from '../repositories/adminComboRepository';
import { assertCalendarDate, assertShowtimeDateIsValid, assertVoucherDates, createShowtimeSchema, createVoucherSchema, getAuditActorMeta, parseJson } from './adminRouteShared';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const patchVoucherSchema = z.object({
  isActive: z.boolean().optional(),
  maxUsage: z.number().int().min(0).optional(),
  validTo: z.string().trim().regex(dateRe).optional(),
});
const voucherQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  scope: z.enum(['ALL', 'PUBLIC', 'STARS_REWARD']).default('ALL'),
  isActive: z.enum(['true', 'false', '1', '0']).optional(),
  q: z.string().trim().max(64).optional(),
});
const comboCategoryEnum = z.enum(['COMBO', 'POPCORN', 'DRINK', 'SNACK']);
const createComboSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).default(''),
  price: z.number().int().min(1000).max(5000000),
  imageUrl: z.string().trim().max(300).default(''),
  category: comboCategoryEnum.default('COMBO'),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});
const updateComboSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  price: z.number().int().min(1000).max(5000000).optional(),
  imageUrl: z.string().trim().max(300).optional(),
  category: comboCategoryEnum.optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export function registerAdminCatalogRoutes(app: Hono<AppEnv>) {
  const guard = [requireAuth, requireRole(['ADMIN'])] as const;
  app.get('/admin/rooms', ...guard, async (context) => {
    const cinemaId = context.req.query('cinemaId')?.trim();
    if (!cinemaId || cinemaId.length > 128) throw new ApiError(400, 'INVALID_QUERY', 'Vui lòng chọn rạp');
    const rooms = await queryAll(context.env.DB,
      'SELECT id, name, format, cinema_id AS cinemaId FROM rooms WHERE cinema_id = ? ORDER BY name, id', cinemaId);
    return success(context, rooms);
  });
  app.post('/admin/showtimes', ...guard, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, createShowtimeSchema);
    assertShowtimeDateIsValid(input.showDate);
    return success(context, await createAdminShowtime(context.env.DB, input, audit), undefined, 201);
  });
  app.get('/admin/vouchers', ...guard, async (context) => {
    const raw = context.req.query();
    const hasFilter = ['page', 'limit', 'scope', 'isActive', 'q'].some((k) => raw[k] !== undefined && raw[k].trim() !== '');
    if (!hasFilter) return success(context, await listAdminVouchers(context.env.DB));
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
    const parsed = voucherQuerySchema.safeParse(cleaned);
    if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', 'Tham số voucher không hợp lệ');
    const isActive = parsed.data.isActive === undefined ? undefined : parsed.data.isActive === 'true' || parsed.data.isActive === '1';
    return success(context, await listAdminVouchersPaginated(context.env.DB, { ...parsed.data, isActive }));
  });
  app.post('/admin/vouchers', ...guard, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, createVoucherSchema);
    assertVoucherDates(input.validFrom, input.validTo);
    if (input.discountType === 'PERCENT' && (input.value < 1 || input.value > 100)) throw new ApiError(400, 'INVALID_VOUCHER_VALUE', 'Phần trăm giảm phải từ 1 đến 100');
    if (input.discountType === 'FIXED' && input.value < 1000) throw new ApiError(400, 'INVALID_VOUCHER_VALUE', 'Mức giảm cố định tối thiểu 1.000đ');
    return success(context, await createAdminVoucher(context.env.DB, input, audit), undefined, 201);
  });
  app.patch('/admin/vouchers/:code', ...guard, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const patch = await parseJson(context.req.raw, patchVoucherSchema);
    if (patch.validTo) assertCalendarDate(patch.validTo, 'INVALID_VOUCHER_DATES', 'Ngày kết thúc voucher không hợp lệ.');
    return success(context, await toggleAdminVoucher(context.env.DB, context.req.param('code'), patch, audit));
  });
  app.get('/admin/combos', ...guard, async (context) => success(context, await listAdminCombos(context.env.DB)));
  app.post('/admin/combos', ...guard, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    return success(context, await createAdminCombo(context.env.DB, await parseJson(context.req.raw, createComboSchema), audit), undefined, 201);
  });
  app.patch('/admin/combos/:id', ...guard, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    return success(context, await updateAdminCombo(context.env.DB, context.req.param('id'), await parseJson(context.req.raw, updateComboSchema), audit));
  });
}
