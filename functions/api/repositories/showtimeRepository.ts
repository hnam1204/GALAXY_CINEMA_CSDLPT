import { queryAll } from '../lib/db';
import { isShowtimeBookable } from '../lib/time';

export interface ShowtimeRecord {
  id: string;
  showtimeId: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
  format: string;
  room: string;
  basePrice: number;
  soldSeats: number;
  isAvailable: boolean;
  isBookable: boolean;
}

interface ShowtimeRow {
  id: string;
  movie_slug: string;
  cinema_id: string;
  show_date: string;
  show_time: string;
  format: string;
  room_name: string;
  base_price: number;
  sold_seats: number;
  status: string;
  movie_status: 'showing' | 'comingSoon';
}

export interface ShowtimeFilters {
  movieSlug?: string;
  cinemaId?: string;
  date?: string;
  region?: string;
}

export async function listShowtimes(db: D1Database, filters: ShowtimeFilters): Promise<ShowtimeRecord[]> {
  const clauses = ["s.status = 'OPEN'"];
  const values: unknown[] = [];
  if (filters.movieSlug) {
    clauses.push('m.slug = ?');
    values.push(filters.movieSlug);
  }
  if (filters.cinemaId && filters.cinemaId !== 'all-cinemas') {
    clauses.push('s.cinema_id = ?');
    values.push(filters.cinemaId);
  }
  if (filters.date) {
    clauses.push('s.show_date = ?');
    values.push(filters.date);
  }
  if (filters.region) {
    clauses.push('c.region = ?');
    values.push(filters.region);
  }
  const rows = await queryAll<ShowtimeRow>(
    db,
    `SELECT s.id, m.slug AS movie_slug, s.cinema_id, s.show_date, s.show_time, s.format,
      r.name AS room_name, s.base_price,
      (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
        WHERE bs.showtime_id = s.id
          AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))) AS sold_seats,
      s.status, m.status AS movie_status
      FROM showtimes s JOIN movies m ON m.id = s.movie_id JOIN cinemas c ON c.id = s.cinema_id
      JOIN rooms r ON r.id = s.room_id WHERE ${clauses.join(' AND ')}
      ORDER BY s.show_date, s.show_time, m.name`,
    ...values,
  );
  return rows.map((row) => ({
    id: row.id,
    showtimeId: row.id,
    movieSlug: row.movie_slug,
    cinemaId: row.cinema_id,
    date: row.show_date,
    time: row.show_time,
    format: row.format,
    room: row.room_name,
    basePrice: row.base_price,
    soldSeats: row.sold_seats,
    isAvailable: row.status === 'OPEN',
    isBookable: row.status === 'OPEN' && row.movie_status === 'showing'
      && isShowtimeBookable(row.show_date, row.show_time),
  }));
}
