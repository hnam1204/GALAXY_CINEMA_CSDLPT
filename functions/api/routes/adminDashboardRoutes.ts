import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { getAdminStats } from '../repositories/adminStatsRepository';

export function registerAdminDashboardRoutes(app: Hono<AppEnv>) {
  app.get('/admin/stats', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const stats = await getAdminStats(context.env.DB);
    if (context.get('user')?.role === 'ADMIN') return success(context, stats);
    const {
      todayBookingsCount, checkedInCount, paidBookingsCount, todayCheckins,
      openAlertsCount, catalogSummary, todayOccupancy, upcomingShowtimesToday,
    } = stats;
    return success(context, {
      todayBookingsCount,
      todayBookings: todayBookingsCount,
      checkedInCount,
      paidBookingsCount,
      todayCheckins,
      openAlertsCount,
      catalogSummary: {
        todayShowtimesCount: catalogSummary.todayShowtimesCount,
        activeCinemasCount: catalogSummary.activeCinemasCount,
      },
      todayOccupancy,
      upcomingShowtimesToday,
      recentBookings: [],
    });
  });
}
