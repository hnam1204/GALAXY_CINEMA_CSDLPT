import { queryAll, queryFirst } from '../lib/db';
import type {
  AdminCatalogSummary, AdminRevenueSplit7d, AdminTodayOccupancy,
  AdminTopMovie7d, AdminUpcomingShowtime,
} from './adminStatsTypes';

export interface CinemaCommandMetrics {
  catalogSummary: AdminCatalogSummary;
  todayOccupancy: AdminTodayOccupancy;
  revenueSplit7d: AdminRevenueSplit7d;
  topMovies7d: AdminTopMovie7d[];
  upcomingShowtimesToday: AdminUpcomingShowtime[];
}

export async function getCinemaCommandMetrics(
  db: D1Database,
  todayVn: string,
  startDate7d: string,
): Promise<CinemaCommandMetrics> {
  const [catalog, occupancy, revSplit, topMovieRows, upcomingRows] = await Promise.all([
    queryFirst<{
      showing_movies: number; coming_soon_movies: number; active_cinemas: number;
      total_rooms: number; today_showtimes: number; active_combos: number; active_vouchers: number;
    }>(db, `SELECT
      (SELECT COUNT(*) FROM movies WHERE status = 'showing' AND is_ended = 0) AS showing_movies,
      (SELECT COUNT(*) FROM movies WHERE status = 'comingSoon' AND is_ended = 0) AS coming_soon_movies,
      (SELECT COUNT(*) FROM cinemas WHERE is_active = 1) AS active_cinemas,
      (SELECT COUNT(*) FROM rooms) AS total_rooms,
      (SELECT COUNT(*) FROM showtimes WHERE show_date = ? AND status = 'OPEN') AS today_showtimes,
      (SELECT COUNT(*) FROM combos WHERE is_active = 1) AS active_combos,
      (SELECT COUNT(*) FROM vouchers WHERE is_active = 1 AND owner_user_id IS NULL) AS active_vouchers`,
    todayVn),
    queryFirst<{ sold_seats: number; total_capacity: number }>(db, `SELECT
      (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
       INNER JOIN showtimes s ON s.id = bs.showtime_id
       WHERE b.status = 'PAID' AND s.show_date = ? AND s.status IN ('OPEN', 'CLOSED')) AS sold_seats,
      (SELECT COALESCE(SUM(r.rows_count * r.cols_count), 0) FROM showtimes s
       INNER JOIN rooms r ON r.id = s.room_id
       WHERE s.show_date = ? AND s.status IN ('OPEN', 'CLOSED')) AS total_capacity`,
    todayVn, todayVn),
    queryFirst<{ ticket_revenue: number; combo_revenue: number }>(db, `SELECT
      (SELECT COALESCE(SUM(bs.price), 0) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
       WHERE b.status = 'PAID' AND date(COALESCE(b.paid_at, b.created_at), '+7 hours') >= ?) AS ticket_revenue,
      (SELECT COALESCE(SUM(bc.quantity * bc.unit_price), 0) FROM booking_combos bc INNER JOIN bookings b ON b.id = bc.booking_id
       WHERE b.status = 'PAID' AND date(COALESCE(b.paid_at, b.created_at), '+7 hours') >= ?) AS combo_revenue`,
    startDate7d, startDate7d),
    queryAll<{ id: string; name: string; poster_url: string; tickets_sold: number; orders_count: number; revenue: number }>(
      db, `SELECT m.id, m.name, m.image_portrait AS poster_url, COUNT(b.id) AS orders_count,
        COALESCE(SUM(b.total_amount), 0) AS revenue,
        COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_sold
      FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
      WHERE b.status = 'PAID' AND date(COALESCE(b.paid_at, b.created_at), '+7 hours') >= ?
      GROUP BY m.id, m.name, m.image_portrait ORDER BY revenue DESC, tickets_sold DESC LIMIT 5`,
      startDate7d,
    ),
    queryAll<{
      id: string; movie_name: string; movie_poster: string; cinema_name: string;
      room_name: string; show_date: string; show_time: string; format: string;
      sold_seats: number; total_seats: number;
    }>(db, `SELECT s.id, m.name AS movie_name, m.image_portrait AS movie_poster,
        c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format,
        (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
         WHERE bs.showtime_id = s.id AND b.status = 'PAID') AS sold_seats,
        (r.rows_count * r.cols_count) AS total_seats
      FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id
      INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id
      WHERE s.show_date = ? AND s.status = 'OPEN' ORDER BY s.show_time ASC LIMIT 6`,
    todayVn),
  ]);

  const soldSeats = Number(occupancy?.sold_seats ?? 0);
  const totalCapacity = Number(occupancy?.total_capacity ?? 0);
  const ratePercent = totalCapacity > 0 ? Math.round((soldSeats / totalCapacity) * 1000) / 10 : 0;
  const ticketRevenue = Number(revSplit?.ticket_revenue ?? 0);
  const comboRevenue = Number(revSplit?.combo_revenue ?? 0);
  const splitTotal = ticketRevenue + comboRevenue;
  const comboSharePercent = splitTotal > 0 ? Math.round((comboRevenue / splitTotal) * 1000) / 10 : 0;

  return {
    catalogSummary: {
      showingMoviesCount: Number(catalog?.showing_movies ?? 0),
      comingSoonMoviesCount: Number(catalog?.coming_soon_movies ?? 0),
      activeCinemasCount: Number(catalog?.active_cinemas ?? 0),
      totalRoomsCount: Number(catalog?.total_rooms ?? 0),
      todayShowtimesCount: Number(catalog?.today_showtimes ?? 0),
      activeCombosCount: Number(catalog?.active_combos ?? 0),
      activePublicVouchersCount: Number(catalog?.active_vouchers ?? 0),
    },
    todayOccupancy: { soldSeats, totalCapacity, ratePercent },
    revenueSplit7d: { ticketRevenue, comboRevenue, comboSharePercent },
    topMovies7d: topMovieRows.map((r) => ({
      id: r.id, name: r.name, posterUrl: r.poster_url,
      ticketsSold: Number(r.tickets_sold ?? 0), ordersCount: Number(r.orders_count ?? 0), revenue: Number(r.revenue ?? 0),
    })),
    upcomingShowtimesToday: upcomingRows.map((r) => ({
      id: r.id, movieName: r.movie_name, moviePoster: r.movie_poster, cinemaName: r.cinema_name,
      roomName: r.room_name, showDate: r.show_date, showTime: r.show_time, format: r.format,
      soldSeats: Number(r.sold_seats ?? 0), totalSeats: Number(r.total_seats ?? 0),
    })),
  };
}
