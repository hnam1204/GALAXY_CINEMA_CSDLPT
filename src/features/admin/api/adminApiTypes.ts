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
  totalRevenue?: number;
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

export interface AdminPaymentAlert {
  id: string;
  bookingId: string | null;
  bookingCode: string | null;
  amount?: number;
  expectedAmount?: number | null;
  discrepancyAmount?: number;
  canRefundTicket?: boolean;
  attemptCount?: number;
  status: string;
  transferContent?: string;
  createdAt: string;
}

export interface AdminMovieItem {
  id: string;
  slug: string;
  name: string;
  status: string;
}

export interface AdminRoom {
  id: string;
  name: string;
  format: string;
  cinemaId: string;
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
