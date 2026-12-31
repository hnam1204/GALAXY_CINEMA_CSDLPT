import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { listAuditLogs } from '../repositories/auditLogRepository';
import { listWebhookLogs, type WebhookOutcome } from '../repositories/webhookLogRepository';

const paginationBase = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(120).optional(),
};

const auditQuerySchema = z.object({
  ...paginationBase,
  action: z.string().trim().max(64).optional(),
  targetType: z.string().trim().max(64).optional(),
  actorRole: z.enum(['ADMIN', 'STAFF']).optional(),
});

const webhookOutcomes = [
  'MATCHED', 'OVERPAID_MATCHED', 'UNDERPAID_NEEDS_REFUND', 'LATE_PAYMENT_NEEDS_REFUND',
  'UNMATCHED', 'DUPLICATE', 'REJECTED', 'ERROR',
] as const;

const webhookQuerySchema = z.object({
  ...paginationBase,
  outcome: z.enum(webhookOutcomes).optional(),
});

function parseQuery<T>(raw: Record<string, string>, schema: z.ZodType<T>): T {
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v.trim() !== '') cleaned[k] = v.trim();
  }
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) {
    throw new ApiError(400, 'INVALID_QUERY', parsed.error.issues[0]?.message || 'Tham số truy vấn không hợp lệ');
  }
  return parsed.data;
}

export function registerAdminAuditRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/audit-logs', ...adminOnly, async (context) => {
    const query = parseQuery(context.req.query(), auditQuerySchema);
    return success(context, await listAuditLogs(context.env.DB, query));
  });

  app.get('/admin/webhook-logs', ...adminOnly, async (context) => {
    const query = parseQuery(context.req.query(), webhookQuerySchema);
    return success(context, await listWebhookLogs(context.env.DB, {
      ...query,
      outcome: query.outcome as WebhookOutcome | undefined,
    }));
  });
}
