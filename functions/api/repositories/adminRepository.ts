import { queryAll, queryFirst } from '../lib/db';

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

export interface AdminStats {
  totalRevenue: number;
  paidBookingsCount: number;
  todayBookingsCount: number;
  checkedInCount: number;
  recentBookings: AdminRecentBooking[];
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

export async function getAdminStats(db: D1Database): Promise<AdminStats> {
  const [kpi, recentRows] = await Promise.all([
    queryFirst<{
      total_revenue: number;
      paid_count: number;
      today_count: number;
      checked_in_count: number;
    }>(
      db,
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS total_revenue,
         SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
         SUM(CASE WHEN date(created_at) = date('now') THEN 1 ELSE 0 END) AS today_count,
         SUM(CASE WHEN checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_in_count
       FROM bookings`,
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
    }>(
      db,
      `SELECT b.id, b.booking_code, m.name AS movie_name, c.name AS cinema_name,
              s.show_date, s.show_time, b.total_amount, b.status, b.checked_in_at, b.created_at
       FROM bookings b
       INNER JOIN showtimes s ON s.id = b.showtime_id
       INNER JOIN movies m ON m.id = s.movie_id
       INNER JOIN cinemas c ON c.id = s.cinema_id
       ORDER BY b.created_at DESC LIMIT 10`,
    ),
  ]);

  return {
    totalRevenue: Number(kpi?.total_revenue ?? 0),
    paidBookingsCount: Number(kpi?.paid_count ?? 0),
    todayBookingsCount: Number(kpi?.today_count ?? 0),
    checkedInCount: Number(kpi?.checked_in_count ?? 0),
    recentBookings: recentRows.map((r) => ({
      id: r.id,
      bookingCode: r.booking_code,
      movieName: r.movie_name,
      cinemaName: r.cinema_name,
      showDate: r.show_date,
      showTime: r.show_time,
      totalAmount: r.total_amount,
      status: r.status,
      checkedInAt: r.checked_in_at,
      createdAt: r.created_at,
    })),
  };
}

export async function findBookingForCheckin(
  db: D1Database,
  bookingCode: string,
): Promise<CheckinBookingInfo | null> {
  const row = await queryFirst<{
    id: string;
    booking_code: string;
    status: string;
    checked_in_at: string | null;
    movie_name: string;
    cinema_name: string;
    room_name: string;
    show_date: string;
    show_time: string;
    format: string;
    total_amount: number;
  }>(
    db,
    `SELECT b.id, b.booking_code, b.status, b.checked_in_at,
            m.name AS movie_name, c.name AS cinema_name, r.name AS room_name,
            s.show_date, s.show_time, s.format, b.total_amount
     FROM bookings b
     INNER JOIN showtimes s ON s.id = b.showtime_id
     INNER JOIN movies m ON m.id = s.movie_id
     INNER JOIN cinemas c ON c.id = s.cinema_id
     INNER JOIN rooms r ON r.id = s.room_id
     WHERE upper(b.booking_code) = upper(?) LIMIT 1`,
    bookingCode,
  );
  if (!row) return null;
  const seatRows = await queryAll<{ seat_code: string }>(
    db,
    'SELECT seat_code FROM booking_seats WHERE booking_id = ?',
    row.id,
  );
  return {
    id: row.id,
    bookingCode: row.booking_code,
    status: row.status,
    checkedInAt: row.checked_in_at,
    movieName: row.movie_name,
    cinemaName: row.cinema_name,
    roomName: row.room_name,
    showDate: row.show_date,
    showTime: row.show_time,
    format: row.format,
    seats: seatRows.map((s) => s.seat_code),
    totalAmount: row.total_amount,
  };
}

export async function markBookingCheckedIn(
  db: D1Database,
  bookingId: string,
  staffUserId: string,
): Promise<string> {
  await db
    .prepare("UPDATE bookings SET checked_in_at = datetime('now'), checked_in_by = ? WHERE id = ?")
    .bind(staffUserId, bookingId)
    .run();
  const row = await queryFirst<{ checked_in_at: string }>(
    db,
    'SELECT checked_in_at FROM bookings WHERE id = ? LIMIT 1',
    bookingId,
  );
  return row?.checked_in_at ?? new Date().toISOString();
}
