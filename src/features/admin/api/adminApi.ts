import { httpClient } from '@/shared/api/httpClient';

export interface AdminRecentBooking {
  id: string;
  bookingCode: string;
  movieName: string;
  cinemaName: string;
  showDate: string;
  showTime: string;
  totalAmount: number;
  status: string;
  checkedInAt: string | null;
  createdAt: string;
}

export interface AdminStatsResponse {
  totalRevenue: number;
  paidBookingsCount: number;
  todayBookingsCount: number;
  checkedInCount: number;
  recentBookings: AdminRecentBooking[];
}

export interface CheckinSuccessResponse {
  bookingCode: string;
  movieName: string;
  cinemaName: string;
  roomName: string;
  showDate: string;
  showTime: string;
  format: string;
  seats: string[];
  checkedInAt: string;
}

export interface AdminMovieItem {
  id: string;
  slug: string;
  name: string;
  status: string;
}

export interface AdminVoucherItem {
  code: string;
  discountType: 'FIXED' | 'PERCENT';
  value: number;
  minOrder: number;
  maxUsage: number;
  usedCount: number;
  isActive: boolean;
}

export function fetchAdminStats() {
  return httpClient<AdminStatsResponse>('/api/admin/stats');
}

export function checkinTicketRequest(payload: { qrToken?: string; bookingCode?: string }) {
  return httpClient<CheckinSuccessResponse>('/api/admin/checkin', { method: 'POST', json: payload });
}

export function fetchAdminMovies() {
  return httpClient<AdminMovieItem[]>('/api/admin/movies');
}

export function createAdminShowtimeRequest(payload: {
  movieId: string;
  cinemaId: string;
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
  maxUsage: number;
}) {
  return httpClient<AdminVoucherItem>('/api/admin/vouchers', { method: 'POST', json: payload });
}

export function toggleAdminVoucherRequest(code: string, isActive: boolean) {
  return httpClient<{ code: string; isActive: boolean }>(
    `/api/admin/vouchers/${encodeURIComponent(code)}`,
    { method: 'PATCH', json: { isActive } },
  );
}
