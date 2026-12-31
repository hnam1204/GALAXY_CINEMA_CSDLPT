import type { MiddlewareHandler } from 'hono';
import { routePath } from 'hono/route';
import type { AppEnv } from '../lib/db';

export const requestAudit: MiddlewareHandler<AppEnv> = async (context, next) => {
  const requestId = crypto.randomUUID();
  context.set('requestId', requestId);
  const start = Date.now();
  await next();
  context.header('X-Request-Id', requestId);
  context.header('X-Robots-Tag', 'noindex, nofollow');
  context.header('X-Content-Type-Options', 'nosniff');
  context.header('X-Frame-Options', 'DENY');
  context.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  context.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  context.header('Referrer-Policy', 'no-referrer');
  context.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; object-src 'none'");
  const status = context.res.status;
  if (status < 400 && context.req.path !== '/api/webhooks/sepay') return;

  // Use Hono's registered pattern only. URLs, route parameters and payloads can contain PII.
  const record = {
    requestId, method: context.req.method, path: routePath(context, -1) || '/api/*',
    status, errorCode: context.get('errorCode') ?? null, durationMs: Date.now() - start,
  };
  console.info(JSON.stringify(record));
};
