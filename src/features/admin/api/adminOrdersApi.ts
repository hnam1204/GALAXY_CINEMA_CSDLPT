import { httpClient } from '@/shared/api/httpClient';
import type { PaginatedAdminList } from './adminApiTypes';

export type OrderStatusFilter = 'ALL' | 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';

export interface AdminOrderStatusCounts {
  ALL: number; PENDING: number; PAID: number; CANCELLED: number; EXPIRED: number; REFUNDED: number;
}

export interface AdminOrderListItem {
  id: string; bookingCode: string; status: string; movieName: string; cinemaName: string;
  roomName: string; showDate: string; showTime: string; format: string; seats: string[];
  checkedInAt: string | null; createdAt: string; paidAt?: string | null; totalAmount?: number;
  voucherCode?: string | null; discountAmount?: number; starsUsed?: number;
  customerName?: string | null; customerEmail?: string | null; customerPhone?: string | null;
}

export interface AdminOrderDetail extends AdminOrderListItem {
  ticketSubtotal?: number;
  comboSubtotal?: number;
  combos: { name: string; quantity: number; unitPrice: number }[];
  checkinNote: string | null;
  paymentTransactions?: {
    id: string; sepayTxId: string | null; amount: number; expectedAmount: number | null;
    discrepancyAmount: number; status: string; createdAt: string; resolvedAt: string | null;
  }[];
  starsLedger?: { id: string; delta: number; type: string; createdAt: string }[];
}

export interface AdminOrdersQueryParams {
  page?: number; limit?: number; status?: OrderStatusFilter;
  cinemaId?: string; movieId?: string; dateFrom?: string; dateTo?: string; q?: string;
}

export interface AdminRevenueSummary {
  dateFrom: string; dateTo: string; grossPaidAmount: number; paidOrdersCount: number;
  paidTicketsCount: number; paidTicketSubtotal: number; paidComboSubtotal: number;
  actualReceivedAmount: number; overpaidDifference: number; refundedAmount: number;
  refundedOrdersCount: number; totalVoucherDiscount: number; totalStarsDiscount: number;
  dailySeries: { date: string; grossPaidAmount: number; actualReceivedAmount: number; paidOrdersCount: number; refundedOrdersCount: number }[];
  byCinema: { cinemaId: string; cinemaName: string; revenue: number; ordersCount: number; ticketsCount: number; sharePercent: number }[];
  byMovie: { movieId: string; movieName: string; revenue: number; ordersCount: number; ticketsCount: number; sharePercent: number }[];
}

function toQs(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== '') qs.set(k, String(v).trim());
  }
  const built = qs.toString();
  return built ? `?${built}` : '';
}

export function fetchAdminOrders(params: AdminOrdersQueryParams, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminOrderListItem> & { statusCounts: AdminOrderStatusCounts }>(
    `/api/admin/orders${toQs({ ...params })}`, { signal },
  );
}

export function buildAdminOrdersExportUrl(params: Omit<AdminOrdersQueryParams, 'page' | 'limit'>): string {
  return `/api/admin/orders/export${toQs({ ...params })}`;
}

export function fetchAdminOrderDetail(code: string, signal?: AbortSignal) {
  return httpClient<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(code)}`, { signal });
}

export function cancelAdminOrderRequest(code: string, reason: string) {
  return httpClient<{ bookingCode: string; status: 'CANCELLED' }>(
    `/api/admin/orders/${encodeURIComponent(code)}/cancel`,
    { method: 'POST', json: { reason } },
  );
}

export function refundAdminOrderRequest(code: string, payload: { reason: string; refundReference?: string }) {
  return httpClient<{ bookingCode: string; status: 'REFUNDED' }>(
    `/api/admin/orders/${encodeURIComponent(code)}/refund`,
    { method: 'POST', json: payload },
  );
}

export function fetchAdminRevenueSummary(
  params: { dateFrom?: string; dateTo?: string; cinemaId?: string },
  signal?: AbortSignal,
) {
  return httpClient<AdminRevenueSummary>(`/api/admin/revenue/summary${toQs({ ...params })}`, { signal });
}
