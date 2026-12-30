import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { getAdminStats } from '../repositories/adminStatsRepository';

export function registerAdminDashboardRoutes(app: Hono<AppEnv>) {
  app.get('/admin/stats', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => (
    success(context, await getAdminStats(context.env.DB))
  ));
}
