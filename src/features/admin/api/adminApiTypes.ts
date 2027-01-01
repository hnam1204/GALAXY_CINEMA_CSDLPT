export type {
  AdminCatalogSummary, AdminRevenueSplit7d, AdminTodayOccupancy,
  AdminTopMovie7d, AdminUpcomingShowtime,
} from './adminStatsApiTypes';
import type {
  AdminCatalogSummary, AdminRevenueSplit7d, AdminTodayOccupancy,
  AdminTopMovie7d, AdminUpcomingShowtime,
} from './adminStatsApiTypes';

export interface AdminRecentBooking {
  id: string; bookingCode: string; movieName: string; cinemaName: string;
  showDate: string; showTime: string; totalAmount: number; status: string;
  checkedInAt: string | null; createdAt: string;
}

export interface DailyRevenuePoint {
  date: string; paidRevenue: number; paidCount: number; refundedCount: number;
}

export interface AdminStatsResponse {
  totalRevenue?: number; paidBookingsCount: number; todayBookingsCount: number;
  checkedInCount: number; todayPaidRevenue?: number; todayPaidBookings?: number;
  todayCheckins?: number; openAlertsCount?: number; stuckReceivedCount?: number;
  recentWebhooksErrorCount?: number; dailyRevenue7d?: DailyRevenuePoint[];
  recentBookings: AdminRecentBooking[]; catalogSummary?: AdminCatalogSummary;
  todayOccupancy?: AdminTodayOccupancy; revenueSplit7d?: AdminRevenueSplit7d;
  topMovies7d?: AdminTopMovie7d[]; upcomingShowtimesToday?: AdminUpcomingShowtime[];
}

export interface PaginatedAdminList<T> {
  items: T[]; page: number; limit: number; total: number;
}

export interface AdminAuditLogItem {
  id: string; actorUserId: string; actorRole: 'ADMIN' | 'STAFF'; action: string;
  targetType: string; targetId: string; beforeJson: string | null; afterJson: string | null;
  ipPrefix: string | null; requestId: string | null; createdAt: string;
}

export interface AdminWebhookLogItem {
  id: string; provider: string; eventId: string | null; transactionId: string | null;
  bookingCode: string | null; outcome: string; attempt: number; httpStatus: number;
  errorCode: string | null; requestId: string | null; receivedAt: string;
}

export interface CheckinSuccessResponse {
  bookingCode: string; movieName: string; cinemaName: string; roomName: string;
  showDate: string; showTime: string; format: string; seats: string[]; checkedInAt: string;
}

export interface AdminPaymentAlert {
  id: string; bookingId: string | null; bookingCode: string | null;
  amount?: number; expectedAmount?: number | null; discrepancyAmount?: number;
  canRefundTicket?: boolean; attemptCount?: number; status: string;
  transferContent?: string; createdAt: string;
}

export interface AdminMovieItem {
  id: string; slug: string; name: string; status: string;
}

export interface AdminRoom {
  id: string; name: string; format: string; cinemaId: string;
}

export interface AdminVoucherItem {
  code: string; discountType: 'FIXED' | 'PERCENT'; value: number; minOrder: number;
  maxDiscount?: number | null; maxUsage: number; usedCount: number; isActive: boolean;
  validFrom?: string | null; validTo?: string | null; ownerUserId?: string | null;
}
