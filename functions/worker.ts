import { sweepExpiredRecords } from './api/repositories/seatHoldCleanupRepository';
import { apiApp } from './api/app';
import type { AppEnv } from './api/lib/db';

type WorkerBindings = AppEnv['Bindings'] & {
  ASSETS: Fetcher;
};

export default {
  scheduled(_event: ScheduledController, env: WorkerBindings, ctx: ExecutionContext) {
    ctx.waitUntil(sweepExpiredRecords(env.DB));
  },

  async fetch(request: Request, env: WorkerBindings, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return apiApp.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
