import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppContext } from './db';

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiEnvelope<T> {
  data: T | null;
  error: ApiErrorBody | null;
  meta: Record<string, unknown> | null;
}

export class ApiError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  readonly details?: unknown;
  readonly headers?: Record<string, string>;

  constructor(
    status: ContentfulStatusCode,
    code: string,
    message: string,
    details?: unknown,
    headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

function respond<T>(
  context: AppContext,
  data: T,
  meta: Record<string, unknown> | undefined,
  status: ContentfulStatusCode,
  cacheControl: string,
) {
  const body: ApiEnvelope<T> = { data, error: null, meta: meta ?? null };
  return context.json(body, status, { 'Cache-Control': cacheControl });
}

export function success<T>(
  context: AppContext,
  data: T,
  meta?: Record<string, unknown>,
  status: ContentfulStatusCode = 200,
) {
  return respond(context, data, meta, status, 'no-store');
}

export function okCached<T>(
  context: AppContext,
  data: T,
  cacheControl: string,
  meta?: Record<string, unknown>,
  status: ContentfulStatusCode = 200,
) {
  return respond(context, data, meta, status, cacheControl);
}

export function failure(context: AppContext, error: ApiError) {
  context.set('errorCode', error.code);
  const body: ApiEnvelope<null> = {
    data: null,
    error: { code: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) },
    meta: null,
  };
  return context.json(body, error.status, { 'Cache-Control': 'no-store', ...error.headers });
}
