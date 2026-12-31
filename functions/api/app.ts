import { Hono } from 'hono';
import type { AppEnv } from './lib/db';
import { ApiError, failure } from './lib/response';
import {
  registerAdminAuditRoutes,
  registerAdminCatalogRoutes,
  registerAdminCheckinRoutes,
  registerAdminCinemaRoutes,
  registerAdminCmsRoutes,
  registerAdminDashboardRoutes,
  registerAdminMovieRoutes,
  registerAdminOrderRoutes,
  registerAdminPaymentRoutes,
  registerAdminRevenueRoutes,
  registerAdminShowtimeRoutes,
  registerAdminUserRoutes,
} from './routes/admin';
import { registerAuthRoutes } from './routes/auth';
import { registerBookingRoutes } from './routes/bookings';
import { registerCatalogRoutes } from './routes/catalog';
import { registerContentRoutes } from './routes/content';
import { registerGeoRoute } from './routes/geo';
import { registerHealthRoute } from './routes/health';
import { registerMemberRoutes } from './routes/member';
import { registerSeatRoutes } from './routes/seats';
import { registerWebhookRoutes } from './routes/webhooks';
import { requestAudit } from './middleware/requestAudit';
import { csrfProtection } from './middleware/csrf';

export const apiApp = new Hono<AppEnv>().basePath('/api');
apiApp.use('*', requestAudit, csrfProtection);
registerHealthRoute(apiApp);
registerGeoRoute(apiApp);
registerCatalogRoutes(apiApp);
registerContentRoutes(apiApp);
registerAuthRoutes(apiApp);
registerMemberRoutes(apiApp);
registerSeatRoutes(apiApp);
registerBookingRoutes(apiApp);
registerWebhookRoutes(apiApp);
registerAdminDashboardRoutes(apiApp);
registerAdminCheckinRoutes(apiApp);
registerAdminCatalogRoutes(apiApp);
registerAdminPaymentRoutes(apiApp);
registerAdminAuditRoutes(apiApp);
registerAdminOrderRoutes(apiApp);
registerAdminRevenueRoutes(apiApp);
registerAdminMovieRoutes(apiApp);
registerAdminCinemaRoutes(apiApp);
registerAdminShowtimeRoutes(apiApp);
registerAdminUserRoutes(apiApp);
registerAdminCmsRoutes(apiApp);

apiApp.notFound((context) => failure(context, new ApiError(404, 'NOT_FOUND', 'Endpoint không tồn tại')));
apiApp.onError((error, context) => {
  if (error instanceof ApiError) return failure(context, error);
  return failure(context, new ApiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi máy chủ'));
});
