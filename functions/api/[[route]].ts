import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';
import type { AppEnv } from './lib/db';
import { ApiError, failure } from './lib/response';
import { registerAdminRoutes } from './routes/admin';
import { registerAuthRoutes } from './routes/auth';
import { registerBookingRoutes } from './routes/bookings';
import { registerCatalogRoutes } from './routes/catalog';
import { registerContentRoutes } from './routes/content';
import { registerHealthRoute } from './routes/health';
import { registerMemberRoutes } from './routes/member';
import { registerSeatRoutes } from './routes/seats';
import { registerWebhookRoutes } from './routes/webhooks';

const app = new Hono<AppEnv>().basePath('/api');
registerHealthRoute(app);
registerCatalogRoutes(app);
registerContentRoutes(app);
registerAuthRoutes(app);
registerMemberRoutes(app);
registerSeatRoutes(app);
registerBookingRoutes(app);
registerWebhookRoutes(app);
registerAdminRoutes(app);

app.notFound((context) => failure(context, new ApiError(404, 'NOT_FOUND', 'Endpoint không tồn tại')));
app.onError((error, context) => {
  if (error instanceof ApiError) return failure(context, error);
  return failure(context, new ApiError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi máy chủ'));
});

export const onRequest = handle(app);
