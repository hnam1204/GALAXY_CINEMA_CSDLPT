import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../lib/db';
import { ApiError } from '../lib/response';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isAllowedOrigin(value: string, requestUrl: URL): boolean {
  let origin: string;
  try {
    origin = new URL(value).origin;
  } catch {
    return false;
  }
  if (origin === requestUrl.origin) return true;
  const localHost = requestUrl.hostname === 'localhost' || requestUrl.hostname === '127.0.0.1';
  return localHost && (origin === 'http://localhost:5173' || origin === 'http://127.0.0.1:5173');
}

export const csrfProtection: MiddlewareHandler<AppEnv> = async (context, next) => {
  if (!MUTATING_METHODS.has(context.req.method) || context.req.path.endsWith('/webhooks/sepay')) {
    await next();
    return;
  }
  if (context.req.header('Sec-Fetch-Site')?.toLowerCase() === 'cross-site') {
    throw new ApiError(403, 'CSRF_FORBIDDEN', 'Yêu cầu không hợp lệ từ nguồn bên ngoài');
  }
  const requestUrl = new URL(context.req.url);
  const origin = context.req.header('Origin');
  const referer = context.req.header('Referer');
  const source = origin || referer;
  if (source && !isAllowedOrigin(source, requestUrl)) {
    throw new ApiError(403, 'CSRF_FORBIDDEN', 'Yêu cầu không hợp lệ từ nguồn bên ngoài');
  }
  await next();
};
