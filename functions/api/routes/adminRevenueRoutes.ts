import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { getVnNowDate } from '../lib/time';
import { requireAuth, requireRole } from '../middleware/auth';
import { getAdminRevenueSummary } from '../repositories/adminRevenueRepository';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;

const revenueQuerySchema = z.object({
  dateFrom: z.string().trim().regex(dateRe, 'dateFrom phải có dạng YYYY-MM-DD').optional(),
  dateTo: z.string().trim().regex(dateRe, 'dateTo phải có dạng YYYY-MM-DD').optional(),
  cinemaId: z.string().trim().max(128).optional(),
});

function defaultRange7d(): { dateFrom: string; dateTo: string } {
  const dateTo = getVnNowDate();
  const [y, m, d] = dateTo.split('-').map(Number);
  const from = new Date(Date.UTC(y, m - 1, d) - 6 * 86_400_000).toISOString().slice(0, 10);
  return { dateFrom: from, dateTo };
}

export function registerAdminRevenueRoutes(app: Hono<AppEnv>) {
  app.get('/admin/revenue/summary', requireAuth, requireRole(['ADMIN']), async (context) => {
    const raw = context.req.query();
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
    const parsed = revenueQuerySchema.safeParse(cleaned);
    if (!parsed.success) {
      throw new ApiError(400, 'INVALID_DATE_RANGE', parsed.error.issues[0]?.message || 'Khoảng ngày không hợp lệ');
    }
    const defaults = defaultRange7d();
    const dateFrom = parsed.data.dateFrom ?? defaults.dateFrom;
    const dateTo = parsed.data.dateTo ?? defaults.dateTo;
    return success(
      context,
      await getAdminRevenueSummary(context.env.DB, { dateFrom, dateTo, cinemaId: parsed.data.cinemaId }),
    );
  });
}
