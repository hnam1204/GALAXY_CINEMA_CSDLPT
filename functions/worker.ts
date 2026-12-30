import { apiApp } from './api/app';
import type { AppEnv } from './api/lib/db';

type WorkerBindings = AppEnv['Bindings'] & {
  ASSETS: Fetcher;
};

export default {
  async fetch(request: Request, env: WorkerBindings, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return apiApp.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
