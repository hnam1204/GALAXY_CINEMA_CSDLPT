import { fetchJson } from '@/shared/api/requestLifecycle';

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
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: unknown,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return typeof value === 'object' && value !== null && 'data' in value && 'error' in value;
}

function fallbackStatusMessage(status: number): string {
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.';
  if (status >= 500) return 'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau.';
  return 'Yêu cầu không thể xử lý. Vui lòng thử lại.';
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const parsed = Number.parseInt(headerValue, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export async function requestEnvelope<T>(
  input: RequestInfo | URL,
  init: HttpClientInit = {},
): Promise<{ data: T; meta?: unknown }> {
  const { json, headers, body, ...rest } = init;
  const resolvedHeaders = new Headers(headers);
  resolvedHeaders.set('Accept', 'application/json');
  let resolvedBody = body;
  if (json !== undefined) {
    resolvedHeaders.set('Content-Type', 'application/json');
    resolvedBody = JSON.stringify(json);
  }

  let response: Response;
  let payload: unknown;
  try {
    ({ response, payload } = await fetchJson(input, {
      ...rest,
      credentials: 'include',
      headers: resolvedHeaders,
      body: resolvedBody,
    }));
  } catch {
    throw new ApiError(
      0,
      'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.',
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    const error = isEnvelope<never>(payload) ? payload.error : null;
    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
    throw new ApiError(
      response.status,
      error?.message || fallbackStatusMessage(response.status),
      error?.code || 'HTTP_ERROR',
      error?.details,
      retryAfter,
    );
  }
  if (!isEnvelope<T>(payload) || payload.data === null) {
    throw new ApiError(response.status, 'Phản hồi từ máy chủ không hợp lệ.', 'INVALID_RESPONSE');
  }
  return { data: payload.data, meta: payload.meta };
}

export async function httpClient<T>(input: RequestInfo | URL, init?: HttpClientInit): Promise<T> {
  return (await requestEnvelope<T>(input, init)).data;
}
