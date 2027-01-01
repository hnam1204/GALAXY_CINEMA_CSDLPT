import type { MiddlewareHandler } from 'hono';
import { clearSessionCookie, getSessionCookie } from '../lib/cookie';
import { sha256Hex } from '../lib/crypto';
import type { AppContext, AppEnv, AuthUser } from '../lib/db';
import { ApiError } from '../lib/response';
import { deleteSessionByTokenHash, findSessionUserByTokenHash } from '../repositories/userRepository';

export type StaffRole = 'ADMIN' | 'STAFF';

async function resolveSession(context: AppContext): Promise<{ user: AuthUser | null; disabled: boolean }> {
  const token = getSessionCookie(context);
  if (!token) return { user: null, disabled: false };
  const tokenHash = await sha256Hex(token);
  context.set('sessionHash', tokenHash);
  const resolved = await findSessionUserByTokenHash(context.env.DB, tokenHash);
  if (resolved.disabled) {
    await deleteSessionByTokenHash(context.env.DB, tokenHash);
    clearSessionCookie(context);
  }
  return resolved;
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (context, next) => {
  const { user, disabled } = await resolveSession(context);
  if (disabled) {
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ.');
  }
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
  }
  context.set('user', user);
  await next();
};

export const optionalAuth: MiddlewareHandler<AppEnv> = async (context, next) => {
  const { user } = await resolveSession(context);
  context.set('user', user);
  await next();
};

export function requireRole(roles: readonly StaffRole[]): MiddlewareHandler<AppEnv> {
  return async (context, next) => {
    const user = context.get('user');
    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    }
    if (!roles.includes(user.role as StaffRole)) {
      throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập chức năng này');
    }
    await next();
  };
}

export const requireMemberOnly: MiddlewareHandler<AppEnv> = async (context, next) => {
  const user = context.get('user');
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
  if (user.role === 'ADMIN' || user.role === 'STAFF') {
    throw new ApiError(
      403,
      'INTERNAL_ROLE_CANNOT_BOOK',
      'Tài khoản quản trị/nhân viên không được sử dụng chức năng đặt vé hoặc tích điểm của khách hàng.',
    );
  }
  await next();
};
