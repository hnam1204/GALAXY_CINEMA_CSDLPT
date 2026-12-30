import { queryAll, queryFirst } from '../lib/db';
import type { AdminStats } from './adminTypes';

export async function getAdminStats(db: D1Database): Promise<AdminStats> {
  const [kpi, recentRows] = await Promise.all([
    queryFirst<{ total_revenue: number; paid_count: number; today_count: number; checked_in_count: number }>(
      db,
      `SELECT COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS total_revenue,
         SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
         SUM(CASE WHEN date(created_at, '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_count,
         SUM(CASE WHEN checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_in_count FROM bookings`,
    ),
    queryAll<{
      id: string;
      booking_code: string;
      movie_name: string;
      cinema_name: string;
      show_date: string;
      show_time: string;
      total_amount: number;
      status: string;
      checked_in_at: string | null;
      created_at: string;
    }>(db, `SELECT b.id, b.booking_code, m.name AS movie_name, c.name AS cinema_name,
      s.show_date, s.show_time, b.total_amount, b.status, b.checked_in_at, b.created_at
      FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
      INNER JOIN cinemas c ON c.id = s.cinema_id ORDER BY b.created_at DESC LIMIT 10`),
  ]);
  return {
    totalRevenue: Number(kpi?.total_revenue ?? 0),
    paidBookingsCount: Number(kpi?.paid_count ?? 0),
    todayBookingsCount: Number(kpi?.today_count ?? 0),
    checkedInCount: Number(kpi?.checked_in_count ?? 0),
    recentBookings: recentRows.map((row) => ({
      id: row.id,
      bookingCode: row.booking_code,
      movieName: row.movie_name,
      cinemaName: row.cinema_name,
      showDate: row.show_date,
      showTime: row.show_time,
      totalAmount: row.total_amount,
      status: row.status,
      checkedInAt: row.checked_in_at,
      createdAt: row.created_at,
    })),
  };
}
