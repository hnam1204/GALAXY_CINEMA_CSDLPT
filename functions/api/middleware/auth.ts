import type { MiddlewareHandler } from 'hono';
import { getSessionCookie } from '../lib/cookie';
import { sha256Hex } from '../lib/crypto';
import type { AppContext, AppEnv, AuthUser } from '../lib/db';
import { ApiError } from '../lib/response';
import { findSessionUserByTokenHash } from '../repositories/userRepository';

export type StaffRole = 'ADMIN' | 'STAFF';

async function resolveSessionUser(context: AppContext): Promise<AuthUser | null> {
  const token = getSessionCookie(context);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  context.set('sessionHash', tokenHash);
  return findSessionUserByTokenHash(context.env.DB, tokenHash);
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (context, next) => {
  const user = await resolveSessionUser(context);
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
  }
  context.set('user', user);
  await next();
};

export const optionalAuth: MiddlewareHandler<AppEnv> = async (context, next) => {
  const user = await resolveSessionUser(context);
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
