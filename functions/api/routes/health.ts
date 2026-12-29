import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { failure, success, ApiError } from '../lib/response';

export function registerHealthRoute(app: Hono<AppEnv>) {
  app.get('/health', async (context) => {
    try {
      await context.env.DB.prepare('SELECT 1 AS ok').first();
      return success(context, { ok: true, db: 'connected' });
    } catch {
      return failure(context, new ApiError(503, 'DB_UNAVAILABLE', 'Không thể kết nối cơ sở dữ liệu'));
    }
  });
}
