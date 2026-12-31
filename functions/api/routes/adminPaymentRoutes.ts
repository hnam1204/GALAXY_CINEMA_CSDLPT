import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { listPaymentAlerts, resolvePaymentAlert } from '../repositories/adminPaymentRepository';
import { parseJson, resolvePaymentAlertSchema } from './adminRouteShared';

export function registerAdminPaymentRoutes(app: Hono<AppEnv>) {
  app.get('/admin/payment-alerts', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => (
    success(context, await listPaymentAlerts(context.env.DB, context.get('user')?.role === 'ADMIN'))
  ));
  app.post('/admin/payment-alerts/:id/resolve', requireAuth, requireRole(['ADMIN']), async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    const input = await parseJson(context.req.raw, resolvePaymentAlertSchema);
    return success(context, await resolvePaymentAlert(
      context.env.DB, context.req.param('id'), user.id, input.note, input.markRefunded === true,
    ));
  });
}
