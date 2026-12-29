import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import { getUserStarsHistory, getUserTickets } from '../repositories/memberRepository';
import { updateUserProfile } from '../repositories/userRepository';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Họ và tên phải có ít nhất 2 ký tự').max(80),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
});

export function registerMemberRoutes(app: Hono<AppEnv>) {
  app.get('/member/tickets', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    const tickets = await getUserTickets(context.env.DB, user.id);
    return success(context, tickets);
  });

  app.get('/member/stars-history', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    const history = await getUserStarsHistory(context.env.DB, user.id);
    return success(context, history);
  });

  app.patch('/member/profile', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    let raw: unknown;
    try {
      raw = await context.req.json();
    } catch {
      throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
    }
    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
    }
    const updated = await updateUserProfile(context.env.DB, user.id, parsed.data);
    return success(context, updated);
  });
}
