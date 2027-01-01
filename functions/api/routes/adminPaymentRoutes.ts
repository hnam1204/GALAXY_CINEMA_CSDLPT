import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { listPaymentAlerts, resolvePaymentAlert } from '../repositories/adminPaymentRepository';
import { getAuditActorMeta, parseJson, resolvePaymentAlertSchema } from './adminRouteShared';

export function registerAdminPaymentRoutes(app: Hono<AppEnv>) {
  app.get('/admin/payment-alerts', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => (
    success(context, await listPaymentAlerts(context.env.DB, context.get('user')?.role === 'ADMIN'))
  ));
  app.post('/admin/payment-alerts/:id/resolve', requireAuth, requireRole(['ADMIN']), async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-alerts:${audit.actorUserId}`, 30, 15);
    const input = await parseJson(context.req.raw, resolvePaymentAlertSchema);
    return success(context, await resolvePaymentAlert(
      context.env.DB, context.req.param('id'), audit.actorUserId, input.note, input.markRefunded === true, audit,
    ));
  });
}
