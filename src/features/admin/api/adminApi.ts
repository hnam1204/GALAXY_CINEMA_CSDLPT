import { httpClient } from '@/shared/api/httpClient';
import type {
  AdminMovieItem,
  AdminPaymentAlert,
  AdminRoom,
  AdminStatsResponse,
  AdminVoucherItem,
  CheckinSuccessResponse,
} from './adminApiTypes';

export type {
  AdminMovieItem,
  AdminPaymentAlert,
  AdminRecentBooking,
  AdminStatsResponse,
  AdminVoucherItem,
  CheckinSuccessResponse,
} from './adminApiTypes';

export function fetchAdminStats() {
  return httpClient<AdminStatsResponse>('/api/admin/stats');
}

export function checkinTicketRequest(payload: { qrToken?: string; bookingCode?: string; reason?: string }) {
  return httpClient<CheckinSuccessResponse>('/api/admin/checkin', { method: 'POST', json: payload });
}

export function fetchAdminMovies() {
  return httpClient<AdminMovieItem[]>('/api/admin/movies');
}

export function fetchAdminRooms(cinemaId: string, signal: AbortSignal) {
  return httpClient<AdminRoom[]>(`/api/admin/rooms?cinemaId=${encodeURIComponent(cinemaId)}`, { signal });
}

export function createAdminShowtimeRequest(payload: {
  movieId: string;
  cinemaId: string;
  roomId: string;
  showDate: string;
  showTime: string;
  format: string;
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
}) {
  return httpClient<{ id: string }>('/api/admin/showtimes', { method: 'POST', json: payload });
}

export function fetchAdminVouchers() {
  return httpClient<AdminVoucherItem[]>('/api/admin/vouchers');
}

export function createAdminVoucherRequest(payload: {
  code: string;
  discountType: 'FIXED' | 'PERCENT';
  value: number;
  minOrder: number;
  maxDiscount?: number | null;
  maxUsage: number;
  validFrom: string;
  validTo: string;
}) {
  return httpClient<AdminVoucherItem>('/api/admin/vouchers', { method: 'POST', json: payload });
}

export function fetchAdminPaymentAlerts() {
  return httpClient<AdminPaymentAlert[]>('/api/admin/payment-alerts');
}

export function resolveAdminPaymentAlertRequest(id: string, payload: { note: string; markRefunded: boolean }) {
  return httpClient<{ id: string; resolved: true; refunded: boolean }>(
    `/api/admin/payment-alerts/${encodeURIComponent(id)}/resolve`,
    { method: 'POST', json: payload },
  );
}

export function toggleAdminVoucherRequest(code: string, patch: boolean | { isActive?: boolean; maxUsage?: number; validTo?: string }) {
  const json = typeof patch === 'boolean' ? { isActive: patch } : patch;
  return httpClient<{ code: string; isActive: boolean }>(
    `/api/admin/vouchers/${encodeURIComponent(code)}`,
    { method: 'PATCH', json },
  );
}
