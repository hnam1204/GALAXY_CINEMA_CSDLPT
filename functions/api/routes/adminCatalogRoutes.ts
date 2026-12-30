import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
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
  assertShowtimeDateIsValid,
  assertVoucherDates,
  createMovieSchema,
  createShowtimeSchema,
  createVoucherSchema,
  parseJson,
  toggleVoucherSchema,
} from './adminRouteShared';

export function registerAdminCatalogRoutes(app: Hono<AppEnv>) {
  const guard = [requireAuth, requireRole(['ADMIN'])] as const;
  app.get('/admin/movies', ...guard, async (context) => success(context, await listAdminMovies(context.env.DB)));
  app.post('/admin/movies', ...guard, async (context) => success(context, await createAdminMovie(context.env.DB, await parseJson(context.req.raw, createMovieSchema)), undefined, 201));
  app.post('/admin/showtimes', ...guard, async (context) => {
    const input = await parseJson(context.req.raw, createShowtimeSchema);
    assertShowtimeDateIsValid(input.showDate);
    return success(context, await createAdminShowtime(context.env.DB, input), undefined, 201);
  });
  app.get('/admin/vouchers', ...guard, async (context) => success(context, await listAdminVouchers(context.env.DB)));
  app.post('/admin/vouchers', ...guard, async (context) => {
    const input = await parseJson(context.req.raw, createVoucherSchema);
    assertVoucherDates(input.validFrom, input.validTo);
    if (input.discountType === 'PERCENT' && (input.value < 1 || input.value > 100)) {
      throw new ApiError(400, 'INVALID_VOUCHER_VALUE', 'Phần trăm giảm phải từ 1 đến 100');
    }
    if (input.discountType === 'FIXED' && input.value < 1000) {
      throw new ApiError(400, 'INVALID_VOUCHER_VALUE', 'Mức giảm cố định tối thiểu 1.000đ');
    }
    return success(context, await createAdminVoucher(context.env.DB, input), undefined, 201);
  });
  app.patch('/admin/vouchers/:code', ...guard, async (context) => success(
    context,
    await toggleAdminVoucher(context.env.DB, context.req.param('code'), (await parseJson(context.req.raw, toggleVoucherSchema)).isActive),
  ));
}
