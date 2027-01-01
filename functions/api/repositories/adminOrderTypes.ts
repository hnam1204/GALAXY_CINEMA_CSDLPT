export type OrderStatusFilter = 'ALL' | 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';

export interface AdminOrderListFilters {
  page: number;
  limit: number;
  status: OrderStatusFilter;
  cinemaId?: string;
  movieId?: string;
  dateFrom?: string;
  dateTo?: string;
  q?: string;
}

export interface AdminOrderStatusCounts {
  ALL: number;
  PENDING: number;
  PAID: number;
  CANCELLED: number;
  EXPIRED: number;
  REFUNDED: number;
}

export interface AdminOrderListItem {
  id: string;
  bookingCode: string;
  status: string;
  movieName: string;
  cinemaName: string;
  roomName: string;
  showDate: string;
  showTime: string;
  format: string;
  seats: string[];
  checkedInAt: string | null;
  createdAt: string;
  paidAt?: string | null;
  totalAmount?: number;
  voucherCode?: string | null;
  discountAmount?: number;
  starsUsed?: number;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
}

export interface AdminOrderDetail extends AdminOrderListItem {
  ticketSubtotal?: number;
  comboSubtotal?: number;
  combos: { name: string; quantity: number; unitPrice?: number }[];
  checkinNote?: string | null;
  paymentTransactions?: {
    id: string;
    sepayTxId: string | null;
    amount: number;
    expectedAmount: number | null;
    discrepancyAmount: number;
    status: string;
    createdAt: string;
    resolvedAt: string | null;
  }[];
  starsLedger?: {
    id: string;
    delta: number;
    type: string;
    createdAt: string;
  }[];
}
