import { queryFirst } from './db';
import { ApiError } from './response';

export async function enforceAuthRateLimit(
  db: D1Database,
  rateKey: string,
  maxAttempts: number,
  windowMinutes = 15,
): Promise<void> {
  await db.prepare("DELETE FROM auth_rate_limits WHERE reset_at <= datetime('now')").run();
  await db
    .prepare(
      `INSERT INTO auth_rate_limits (rate_key, attempts, reset_at)
       VALUES (?, 1, datetime('now', ?))
       ON CONFLICT(rate_key) DO UPDATE SET
         attempts = CASE WHEN reset_at <= datetime('now') THEN 1 ELSE attempts + 1 END,
         reset_at = CASE WHEN reset_at <= datetime('now') THEN datetime('now', ?) ELSE reset_at END`,
    )
    .bind(rateKey, `+${windowMinutes} minutes`, `+${windowMinutes} minutes`)
    .run();

  const row = await queryFirst<{ attempts: number; reset_at: string }>(
    db,
    'SELECT attempts, reset_at FROM auth_rate_limits WHERE rate_key = ? LIMIT 1',
    rateKey,
  );
  if (!row || row.attempts <= maxAttempts) return;
  const resetMs = Date.parse(`${row.reset_at.replace(' ', 'T')}Z`);
  const retryAfter = Math.max(1, Math.ceil((resetMs - Date.now()) / 1000));
  throw new ApiError(429, 'RATE_LIMITED', 'Quá nhiều yêu cầu. Vui lòng thử lại sau.', undefined, {
    'Retry-After': String(retryAfter),
  });
}

export function getClientIp(request: Request): string {
  const hostname = new URL(request.url).hostname;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  const cloudflareIp = request.headers.get('CF-Connecting-IP');
  if (cloudflareIp && request.headers.has('CF-Ray') && !isLocalHost) return cloudflareIp;
  return 'local-client';
}

export async function resetAuthRateLimit(db: D1Database, rateKey: string): Promise<void> {
  await db.prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?').bind(rateKey).run();
}
