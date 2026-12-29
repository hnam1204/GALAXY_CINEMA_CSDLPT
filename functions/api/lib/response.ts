import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppContext } from './db';

export interface ApiErrorBody {
  code: string;
  message: string;
}

export interface ApiEnvelope<T> {
  data: T | null;
  error: ApiErrorBody | null;
  meta: Record<string, unknown> | null;
}

export class ApiError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;

  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function success<T>(
  context: AppContext,
  data: T,
  meta?: Record<string, unknown>,
  status: ContentfulStatusCode = 200,
) {
  const body: ApiEnvelope<T> = { data, error: null, meta: meta ?? null };
  return context.json(body, status);
}

export function failure(context: AppContext, error: ApiError) {
  const body: ApiEnvelope<null> = {
    data: null,
    error: { code: error.code, message: error.message },
    meta: null,
  };
  return context.json(body, error.status);
}
