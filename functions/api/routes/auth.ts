import type { Hono } from 'hono';
import { clearSessionCookie, getSessionCookie, setSessionCookie } from '../lib/cookie';
import { generateSessionToken, hashPassword, sha256Hex, verifyPassword } from '../lib/crypto';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { enforceAuthRateLimit, getClientIp, resetAuthRateLimit } from '../lib/rateLimit';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { addStarsLedgerEntry } from '../repositories/memberRepository';
import {
  createSession,
  createUser,
  deleteSessionByTokenHash,
  findUserByEmail,
  findUserById,
  findUserByPhone,
} from '../repositories/userRepository';
import { forgotSchema, loginSchema, registerSchema } from './authSchemas';
import { parseBody } from './authRouteShared';
function mapUniqueConstraintError(error: unknown): never {
  if (error instanceof Error) {
    if (/UNIQUE.*users\.phone|users\.phone.*UNIQUE|idx_users_phone_unique/i.test(error.message)) {
      throw new ApiError(409, 'PHONE_EXISTS', 'Số điện thoại đã được đăng ký');
    }
    if (/UNIQUE.*users\.email|users\.email.*UNIQUE/i.test(error.message)) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'Email đã được đăng ký');
    }
  }
  throw error;
}

export function registerAuthRoutes(app: Hono<AppEnv>) {
  app.post('/auth/register', async (context) => {
    await enforceAuthRateLimit(context.env.DB, `register:${getClientIp(context.req.raw)}`, 5);
    const input = await parseBody(context.req.raw, registerSchema);
    const [existingEmail, existingPhone] = await Promise.all([
      findUserByEmail(context.env.DB, input.email),
      findUserByPhone(context.env.DB, input.phone),
    ]);
    if (existingEmail) throw new ApiError(409, 'EMAIL_EXISTS', 'Email đã được đăng ký');
    if (existingPhone) throw new ApiError(409, 'PHONE_EXISTS', 'Số điện thoại đã được đăng ký');

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(input.password);
    try {
      await createUser(context.env.DB, {
        id: userId,
        email: input.email,
        phone: input.phone,
        name: input.name,
        gender: input.gender,
        birthDate: input.birthDate,
        passwordHash,
      });
    } catch (error) {
      mapUniqueConstraintError(error);
    }
    await addStarsLedgerEntry(context.env.DB, {
      id: crypto.randomUUID(),
      userId,
      delta: 20,
      type: 'EARN',
      idempotencyKey: `welcome:${userId}`,
    });
    const token = generateSessionToken();
    await createSession(context.env.DB, { id: crypto.randomUUID(), userId, tokenHash: await sha256Hex(token) });
    setSessionCookie(context, token);
    return success(context, await findUserById(context.env.DB, userId), undefined, 201);
  });

  app.post('/auth/login', async (context) => {
    const input = await parseBody(context.req.raw, loginSchema);
    const ipKey = `login:${getClientIp(context.req.raw)}`;
    const accountKey = `login:acct:${input.email.trim().toLowerCase()}`;
    await enforceAuthRateLimit(context.env.DB, ipKey, 10);
    await enforceAuthRateLimit(context.env.DB, accountKey, 10);
    const record = await findUserByEmail(context.env.DB, input.email);
    const valid = await verifyPassword(input.password, record?.password_hash ?? null);
    if (!record || !valid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
    }
    if (record.is_active === 0) {
      throw new ApiError(403, 'ACCOUNT_DISABLED', 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ.');
    }
    await Promise.all([resetAuthRateLimit(context.env.DB, ipKey), resetAuthRateLimit(context.env.DB, accountKey)]);
    const token = generateSessionToken();
    await createSession(context.env.DB, { id: crypto.randomUUID(), userId: record.id, tokenHash: await sha256Hex(token) });
    setSessionCookie(context, token);
    return success(context, await findUserById(context.env.DB, record.id));
  });

  app.post('/auth/logout', async (context) => {
    const token = getSessionCookie(context);
    if (token) await deleteSessionByTokenHash(context.env.DB, await sha256Hex(token));
    clearSessionCookie(context);
    return success(context, { ok: true });
  });

  app.get('/auth/session', optionalAuth, (context) => success(context, { user: context.get('user') }));
  app.get('/auth/me', requireAuth, (context) => success(context, context.get('user')));

  app.post('/auth/forgot-password', async (context) => {
    const input = await parseBody(context.req.raw, forgotSchema);
    const ipKey = `forgot:${getClientIp(context.req.raw)}`;
    const accountKey = `forgot:acct:${input.email.trim().toLowerCase()}`;
    await enforceAuthRateLimit(context.env.DB, ipKey, 10);
    await enforceAuthRateLimit(context.env.DB, accountKey, 10);
    throw new ApiError(503, 'SERVER_MISCONFIGURED', 'Tạm thời chưa có dịch vụ gửi thư khôi phục mật khẩu.');
  });
}
