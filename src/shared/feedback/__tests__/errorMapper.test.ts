import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api/httpClient';
import { formatBookingStatusVi, mapApiErrorToFeedback } from '../errorMapper';

describe('errorMapper', () => {
  it('maps RATE_LIMITED with Retry-After seconds', () => {
    const err = new ApiError(429, 'Too Many Requests', 'RATE_LIMITED', undefined, 45);
    const mapped = mapApiErrorToFeedback(err);
    expect(mapped.tone).toBe('warning');
    expect(mapped.message).toContain('45 giây');
  });

  it('maps CSRF_FORBIDDEN and NETWORK_ERROR cleanly in Vietnamese', () => {
    expect(mapApiErrorToFeedback(new ApiError(403, 'bad', 'CSRF_FORBIDDEN')).title).toContain('bảo mật');
    expect(mapApiErrorToFeedback(new ApiError(0, 'Failed to fetch', 'NETWORK_ERROR')).title).toContain('Mất kết nối');
  });

  it('sanitizes raw SQLITE or English error messages', () => {
    const err = new ApiError(500, 'SQLITE_CONSTRAINT: UNIQUE failed', 'INTERNAL_ERROR');
    const mapped = mapApiErrorToFeedback(err);
    expect(mapped.message).not.toContain('SQLITE_');
  });

  it('translates booking status enums to Vietnamese', () => {
    expect(formatBookingStatusVi('EXPIRED')).toBe('Đã hết hạn');
    expect(formatBookingStatusVi('CANCELLED')).toBe('Đã hủy');
    expect(formatBookingStatusVi('PAID')).toBe('Đã thanh toán');
  });

  it('maps member password, voucher ownership, and stars errors', () => {
    expect(mapApiErrorToFeedback(new ApiError(400, 'bad', 'INVALID_CURRENT_PASSWORD')).tone).toBe('danger');
    expect(mapApiErrorToFeedback(new ApiError(403, 'bad', 'VOUCHER_NOT_OWNED')).message).toContain('tài khoản khác');
    expect(mapApiErrorToFeedback(new ApiError(400, 'bad', 'INSUFFICIENT_STARS')).title).toContain('Stars');
  });
});
