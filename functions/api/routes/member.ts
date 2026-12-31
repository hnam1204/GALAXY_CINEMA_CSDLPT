import type { Hono } from 'hono';
import { hashPassword, verifyPassword } from '../lib/crypto';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import {
  getUserRedeemedVouchers,
  getUserStarsHistory,
  getUserTickets,
  redeemStarsForVoucher,
} from '../repositories/memberRepository';
import {
  findUserByPhone,
  findUserPasswordHashById,
  updateUserPasswordHash,
  updateUserProfile,
} from '../repositories/userRepository';
import { parseBody } from './authRouteShared';
import { changePasswordSchema, redeemStarsSchema, updateProfileSchema } from './authSchemas';

export function registerMemberRoutes(app: Hono<AppEnv>) {
  app.get('/member/tickets', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    return success(context, await getUserTickets(context.env.DB, user.id));
  });

  app.get('/member/stars-history', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    return success(context, await getUserStarsHistory(context.env.DB, user.id));
  });

  app.get('/member/stars', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    const [history, redeemedVouchers] = await Promise.all([
      getUserStarsHistory(context.env.DB, user.id),
      getUserRedeemedVouchers(context.env.DB, user.id),
    ]);
    return success(context, { history, redeemedVouchers });
  });

  app.post('/member/stars/redeem', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    const input = await parseBody(context.req.raw, redeemStarsSchema);
    const result = await redeemStarsForVoucher(context.env.DB, user.id, input.stars);
    return success(context, result, undefined, 201);
  });

  app.post('/member/change-password', requireAuth, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập');
    const input = await parseBody(context.req.raw, changePasswordSchema);
    const currentHash = await findUserPasswordHashById(context.env.DB, user.id);
    const valid = currentHash ? await verifyPassword(input.currentPassword, currentHash) : false;
    if (!valid) throw new ApiError(400, 'INVALID_CURRENT_PASSWORD', 'Mật khẩu hiện tại không chính xác');
    const nextHash = await hashPassword(input.newPassword);
    await updateUserPasswordHash(context.env.DB, user.id, nextHash);
    return success(context, { ok: true });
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
