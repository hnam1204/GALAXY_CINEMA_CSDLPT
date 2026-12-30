import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import { getUserStarsHistory, getUserTickets } from '../repositories/memberRepository';
import { findUserByPhone, updateUserProfile } from '../repositories/userRepository';
import { parseBody } from './authRouteShared';
import { updateProfileSchema } from './authSchemas';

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
    const input = await parseBody(context.req.raw, updateProfileSchema);
    const existingPhone = await findUserByPhone(context.env.DB, input.phone);
    if (existingPhone && existingPhone.id !== user.id) {
      throw new ApiError(409, 'PHONE_EXISTS', 'Số điện thoại đã được sử dụng bởi tài khoản khác');
    }
    try {
      const updated = await updateUserProfile(context.env.DB, user.id, input);
      return success(context, updated);
    } catch (error) {
      if (error instanceof Error && /UNIQUE.*users\.phone|idx_users_phone_unique/i.test(error.message)) {
        throw new ApiError(409, 'PHONE_EXISTS', 'Số điện thoại đã được sử dụng bởi tài khoản khác');
      }
      throw error;
    }
  });
}
