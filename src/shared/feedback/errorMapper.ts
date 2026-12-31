import { ApiError } from '@/shared/api/httpClient';

import { ERROR_CATALOG, type MappedFeedback } from './errorCatalog';
export type { MappedFeedback } from './errorCatalog';

const STATUS_VI: Record<string, string> = {
  PAID: 'Đã thanh toán',
  PENDING: 'Chờ thanh toán',
  EXPIRED: 'Đã hết hạn',
  CANCELLED: 'Đã hủy',
  REFUNDED: 'Đã hoàn tiền',
};

export function formatBookingStatusVi(status?: string | null): string {
  if (!status) return 'Không xác định';
  return STATUS_VI[status.toUpperCase()] || 'Không còn hiệu lực';
}

function formatRetryWait(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'ít phút';
  return seconds < 60 ? `${seconds} giây` : `${Math.ceil(seconds / 60)} phút`;
}

export function mapApiErrorToFeedback(error: unknown): MappedFeedback {
  if (error instanceof ApiError) {
    if (error.status === 429 || error.code === 'RATE_LIMITED') {
      return {
        ...ERROR_CATALOG.RATE_LIMITED,
        message: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${formatRetryWait(error.retryAfterSeconds)}.`,
      };
    }
    if (Object.hasOwn(ERROR_CATALOG, error.code)) return ERROR_CATALOG[error.code];
    if (error.status === 401) return ERROR_CATALOG.UNAUTHORIZED;
    if (error.status === 403) return ERROR_CATALOG.FORBIDDEN;
    if (error.status === 0) return ERROR_CATALOG.NETWORK_ERROR;
  }
  return { title: 'Đã xảy ra sự cố', message: 'Vui lòng thử lại sau.', tone: 'danger' };
}
