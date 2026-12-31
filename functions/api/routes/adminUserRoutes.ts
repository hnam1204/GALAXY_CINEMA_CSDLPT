import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { adjustAdminUserStars, updateAdminUserRole, updateAdminUserStatus } from '../repositories/adminUserActionRepository';
import { getAdminUserDetail, listAdminUsers } from '../repositories/adminUserQueryRepository';
import { getAuditActorMeta, parseJson } from './adminRouteShared';

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  role: z.enum(['ALL', 'MEMBER', 'STAFF', 'ADMIN']).default('ALL'),
  status: z.enum(['ALL', 'ACTIVE', 'DISABLED']).default('ALL'),
  q: z.string().trim().max(120).optional(),
});

const statusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(300).optional(),
}).superRefine((v, ctx) => {
  if (!v.isActive && (!v.reason || v.reason.length < 5)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Vui lòng nhập lý do khóa tài khoản (tối thiểu 5 ký tự).' });
  }
});

const roleSchema = z.object({
  role: z.enum(['MEMBER', 'STAFF', 'ADMIN']),
  reason: z.string().trim().min(5, 'Lý do tối thiểu 5 ký tự').max(300),
});

const starsAdjustSchema = z.object({
  delta: z.number().int().min(-5000).max(5000).refine((v) => v !== 0, 'Số điểm điều chỉnh phải khác 0'),
  reason: z.string().trim().min(5, 'Lý do tối thiểu 5 ký tự').max(300),
});

export function registerAdminUserRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/users', ...adminOnly, async (context) => {
    const raw = context.req.query();
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
    const parsed = listUsersQuerySchema.safeParse(cleaned);
    if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', parsed.error.issues[0]?.message || 'Tham số không hợp lệ');
    return success(context, await listAdminUsers(context.env.DB, parsed.data));
  });

  app.get('/admin/users/:id', ...adminOnly, async (context) => {
    return success(context, await getAdminUserDetail(context.env.DB, context.req.param('id')));
  });

  app.patch('/admin/users/:id/status', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-users:${audit.actorUserId}`, 40, 15);
    const input = await parseJson(context.req.raw, statusSchema);
    return success(context, await updateAdminUserStatus(context.env.DB, context.req.param('id'), input, audit));
  });

  app.patch('/admin/users/:id/role', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-users:${audit.actorUserId}`, 40, 15);
    const input = await parseJson(context.req.raw, roleSchema);
    return success(context, await updateAdminUserRole(context.env.DB, context.req.param('id'), input, audit));
  });

  app.post('/admin/users/:id/stars-adjust', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-users:${audit.actorUserId}`, 40, 15);
    const input = await parseJson(context.req.raw, starsAdjustSchema);
    return success(context, await adjustAdminUserStars(context.env.DB, context.req.param('id'), input, audit), undefined, 201);
  });
}
