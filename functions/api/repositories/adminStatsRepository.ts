import { queryAll, queryFirst } from '../lib/db';
import { getVnNowDate } from '../lib/time';
import { getCinemaCommandMetrics } from './adminStatsCinemaRepository';
import type { AdminStats, DailyRevenuePoint } from './adminTypes';

const ALERT_STATUSES = "'LATE_PAYMENT_NEEDS_REFUND', 'UNDERPAID', 'OVERPAID_MATCHED', 'UNMATCHED'";

function buildLast7VnDates(): string[] {
  const todayStr = getVnNowDate();
  const [y, m, d] = todayStr.split('-').map(Number);
  const baseMs = Date.UTC(y, m - 1, d);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(baseMs - (6 - i) * 86_400_000);
    return dt.toISOString().slice(0, 10);
  });
}

export async function getAdminStats(db: D1Database): Promise<AdminStats> {
  const dates = buildLast7VnDates();
  const startDate = dates[0];
  const todayVn = dates[dates.length - 1];
  const [kpi, ops, dailyRows, recentRows, cinemaMetrics] = await Promise.all([
    queryFirst<{
      total_revenue: number; paid_count: number; today_count: number; checked_in_count: number;
      today_paid_revenue: number; today_paid_count: number; today_checkins: number;
    }>(
      db,
      `SELECT COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS total_revenue,
         SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
         SUM(CASE WHEN date(created_at, '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_count,
         SUM(CASE WHEN checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_in_count,
         COALESCE(SUM(CASE WHEN status = 'PAID' AND date(COALESCE(paid_at, created_at), '+7 hours') = date('now', '+7 hours') THEN total_amount ELSE 0 END), 0) AS today_paid_revenue,
         SUM(CASE WHEN status = 'PAID' AND date(COALESCE(paid_at, created_at), '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_paid_count,
         SUM(CASE WHEN checked_in_at IS NOT NULL AND date(checked_in_at, '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_checkins
       FROM bookings`,
    ),
    queryFirst<{ open_alerts: number; stuck_received: number; webhook_errors: number }>(
      db,
      `SELECT
         (SELECT COUNT(*) FROM payment_transactions WHERE resolved_at IS NULL AND (status IN (${ALERT_STATUSES}) OR (status = 'RECEIVED' AND created_at < datetime('now', '-2 minutes')))) AS open_alerts,
         (SELECT COUNT(*) FROM payment_transactions WHERE resolved_at IS NULL AND status = 'RECEIVED' AND created_at < datetime('now', '-2 minutes')) AS stuck_received,
         (SELECT COUNT(*) FROM webhook_logs WHERE outcome IN ('REJECTED', 'ERROR', 'UNDERPAID_NEEDS_REFUND', 'LATE_PAYMENT_NEEDS_REFUND') AND received_at >= datetime('now', '-24 hours')) AS webhook_errors`,
    ),
    queryAll<{ vn_date: string; paid_revenue: number; paid_count: number; refunded_count: number }>(
      db,
      `SELECT date(COALESCE(paid_at, created_at), '+7 hours') AS vn_date,
         COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS paid_revenue,
         SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
         SUM(CASE WHEN status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_count
       FROM bookings
       WHERE status IN ('PAID', 'REFUNDED') AND date(COALESCE(paid_at, created_at), '+7 hours') >= ?
       GROUP BY vn_date`,
      startDate,
    ),
    queryAll<{
      id: string; booking_code: string; movie_name: string; cinema_name: string;
      show_date: string; show_time: string; total_amount: number; status: string;
      checked_in_at: string | null; created_at: string;
    }>(db, `SELECT b.id, b.booking_code, m.name AS movie_name, c.name AS cinema_name,
      s.show_date, s.show_time, b.total_amount, b.status, b.checked_in_at, b.created_at
      FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
      INNER JOIN cinemas c ON c.id = s.cinema_id ORDER BY b.created_at DESC LIMIT 10`),
    getCinemaCommandMetrics(db, todayVn, startDate),
  ]);

  const byDate = new Map(dailyRows.map((r) => [r.vn_date, r]));
  const dailyRevenue7d: DailyRevenuePoint[] = dates.map((date) => {
    const row = byDate.get(date);
    return {
      date,
      paidRevenue: Number(row?.paid_revenue ?? 0),
      paidCount: Number(row?.paid_count ?? 0),
      refundedCount: Number(row?.refunded_count ?? 0),
    };
  });

  return {
    totalRevenue: Number(kpi?.total_revenue ?? 0),
    paidBookingsCount: Number(kpi?.paid_count ?? 0),
    todayBookingsCount: Number(kpi?.today_count ?? 0),
    checkedInCount: Number(kpi?.checked_in_count ?? 0),
    todayPaidRevenue: Number(kpi?.today_paid_revenue ?? 0),
    todayPaidBookings: Number(kpi?.today_paid_count ?? 0),
    todayCheckins: Number(kpi?.today_checkins ?? 0),
    openAlertsCount: Number(ops?.open_alerts ?? 0),
    stuckReceivedCount: Number(ops?.stuck_received ?? 0),
    recentWebhooksErrorCount: Number(ops?.webhook_errors ?? 0),
    dailyRevenue7d,
    recentBookings: recentRows.map((row) => ({
      id: row.id, bookingCode: row.booking_code, movieName: row.movie_name,
      cinemaName: row.cinema_name, showDate: row.show_date, showTime: row.show_time,
      totalAmount: row.total_amount, status: row.status, checkedInAt: row.checked_in_at,
      createdAt: row.created_at,
    })),
    ...cinemaMetrics,
  };
}
