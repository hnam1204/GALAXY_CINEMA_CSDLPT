import type { Hono } from 'hono';
import { z } from 'zod';
import { clearSessionCookie, getSessionCookie, setSessionCookie } from '../lib/cookie';
import { generateSessionToken, hashPassword, sha256Hex, verifyPassword } from '../lib/crypto';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { requireAuth } from '../middleware/auth';
import { addStarsLedgerEntry } from '../repositories/memberRepository';
import {
  createSession,
  createUser,
  deleteSessionByTokenHash,
  findUserByEmail,
  findUserById,
} from '../repositories/userRepository';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Họ và tên phải có ít nhất 2 ký tự').max(80),
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
});

async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
  }
  return parsed.data;
}

export function registerAuthRoutes(app: Hono<AppEnv>) {
  app.post('/auth/register', async (context) => {
    const input = await parseBody(context.req.raw, registerSchema);
    const existing = await findUserByEmail(context.env.DB, input.email);
    if (existing) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'Email đã được đăng ký');
    }
    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(input.password);
    await createUser(context.env.DB, {
      id: userId,
      email: input.email,
      phone: input.phone,
      name: input.name,
      passwordHash,
    });
    await addStarsLedgerEntry(context.env.DB, {
      id: crypto.randomUUID(),
      userId,
      delta: 20,
      type: 'EARN',
      idempotencyKey: `welcome:${userId}`,
    });
    const token = generateSessionToken();
    await createSession(context.env.DB, {
      id: crypto.randomUUID(),
      userId,
      tokenHash: await sha256Hex(token),
    });
    setSessionCookie(context, token);
    const user = await findUserById(context.env.DB, userId);
    return success(context, user, undefined, 201);
  });

  app.post('/auth/login', async (context) => {
    const input = await parseBody(context.req.raw, loginSchema);
    const record = await findUserByEmail(context.env.DB, input.email);
    const valid = record ? await verifyPassword(input.password, record.password_hash) : false;
    if (!record || !valid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
    }
    const token = generateSessionToken();
    await createSession(context.env.DB, {
      id: crypto.randomUUID(),
      userId: record.id,
      tokenHash: await sha256Hex(token),
    });
    setSessionCookie(context, token);
    const user = await findUserById(context.env.DB, record.id);
    return success(context, user);
  });

  app.post('/auth/logout', async (context) => {
    const token = getSessionCookie(context);
    if (token) {
      await deleteSessionByTokenHash(context.env.DB, await sha256Hex(token));
    }
    clearSessionCookie(context);
    return success(context, { ok: true });
  });

  app.get('/auth/me', requireAuth, (context) => {
    return success(context, context.get('user'));
  });

  app.post('/auth/forgot-password', async (context) => {
    await parseBody(context.req.raw, forgotSchema);
    return success(context, {
      message: 'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.',
    });
  });
}
