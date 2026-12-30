export interface ApiErrorPayload {
  code?: string;
  message?: string;
  details?: unknown;
}

interface ApiEnvelope<T> {
  data: T | null;
  error: ApiErrorPayload | null;
  meta?: unknown;
}

export interface HttpClientInit extends Omit<RequestInit, 'body'> {
  body?: BodyInit | null;
  json?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, message: string, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return typeof value === 'object' && value !== null && 'data' in value && 'error' in value;
}

export async function httpClient<T>(
  input: RequestInfo | URL,
  init: HttpClientInit = {},
): Promise<T> {
  const { json, headers, body, ...rest } = init;
  const resolvedHeaders = new Headers(headers);
  resolvedHeaders.set('Accept', 'application/json');
  let resolvedBody = body;
  if (json !== undefined) {
    resolvedHeaders.set('Content-Type', 'application/json');
    resolvedBody = JSON.stringify(json);
  }

  const response = await fetch(input, {
    ...rest,
    credentials: 'include',
    headers: resolvedHeaders,
    body: resolvedBody,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = isEnvelope<never>(payload) ? payload.error : null;
    throw new ApiError(
      response.status,
      error?.message || response.statusText || 'Request thất bại',
      error?.code || 'HTTP_ERROR',
      error?.details,
    );
  }
  if (!isEnvelope<T>(payload) || payload.data === null) {
    throw new ApiError(response.status, 'Phản hồi API không hợp lệ', 'INVALID_RESPONSE');
  }
  return payload.data;
}
