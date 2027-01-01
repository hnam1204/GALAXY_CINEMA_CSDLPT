import type {
  AdminCatalogSummary,
  AdminRevenueSplit7d,
  AdminTodayOccupancy,
  AdminTopMovie7d,
  AdminUpcomingShowtime,
} from './adminStatsTypes';

export type {
  AdminCatalogSummary,
  AdminRevenueSplit7d,
  AdminTodayOccupancy,
  AdminTopMovie7d,
  AdminUpcomingShowtime,
  StaffCatalogSummary,
} from './adminStatsTypes';

export interface AdminMovieItem {
  id: string;
  slug: string;
  name: string;
  age: string;
  duration: number;
  startDate: string;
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

export interface DailyRevenuePoint {
  date: string;
  paidRevenue: number;
  paidCount: number;
  refundedCount: number;
}

export interface AdminStats {
  totalRevenue: number;
  paidBookingsCount: number;
  todayBookingsCount: number;
  checkedInCount: number;
  todayPaidRevenue: number;
  todayPaidBookings: number;
  todayCheckins: number;
  openAlertsCount: number;
  stuckReceivedCount: number;
  recentWebhooksErrorCount: number;
  dailyRevenue7d: DailyRevenuePoint[];
  recentBookings: AdminRecentBooking[];
  catalogSummary: AdminCatalogSummary;
  todayOccupancy: AdminTodayOccupancy;
  revenueSplit7d: AdminRevenueSplit7d;
  topMovies7d: AdminTopMovie7d[];
  upcomingShowtimesToday: AdminUpcomingShowtime[];
}

export interface CheckinBookingInfo {
  id: string;
  bookingCode: string;
  status: string;
  checkedInAt: string | null;
  movieName: string;
  cinemaName: string;
  roomName: string;
  showDate: string;
  showTime: string;
  format: string;
  seats: string[];
  totalAmount: number;
}

export interface PaymentAlert {
  id: string;
  bookingId: string | null;
  bookingCode: string | null;
  amount?: number;
  expectedAmount?: number | null;
  discrepancyAmount?: number;
  status: string;
  transferContent?: string;
  canRefundTicket?: boolean;
  attemptCount?: number;
  createdAt: string;
}
