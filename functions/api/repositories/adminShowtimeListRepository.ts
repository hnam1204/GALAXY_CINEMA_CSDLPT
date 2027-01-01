import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement, buildConditionalAuditLogStatement } from './auditLogRepository';

export interface AdminShowtimeListFilters {
  page: number; limit: number; cinemaId?: string; roomId?: string; movieId?: string;
  dateFrom?: string; dateTo?: string; status?: 'ALL' | 'OPEN' | 'CLOSED' | 'CANCELLED';
}

export interface AdminShowtimeListItem {
  id: string; movieId: string; movieName: string; cinemaId: string; cinemaName: string;
  roomId: string; roomName: string; showDate: string; showTime: string; format: string;
  status: string; soldSeatsCount: number; pendingSeatsCount: number; totalSeats: number;
  basePrice?: number; vipPrice?: number; sweetboxPrice?: number;
}

export async function listAdminShowtimes(db: D1Database, filters: AdminShowtimeListFilters, isAdmin: boolean) {
  const page = Math.max(1, filters.page), limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [], params: unknown[] = [];
  if (filters.cinemaId) { clauses.push('s.cinema_id = ?'); params.push(filters.cinemaId); }
  if (filters.roomId) { clauses.push('s.room_id = ?'); params.push(filters.roomId); }
  if (filters.movieId) { clauses.push('s.movie_id = ?'); params.push(filters.movieId); }
  if (filters.dateFrom) { clauses.push('s.show_date >= ?'); params.push(filters.dateFrom); }
  if (filters.dateTo) { clauses.push('s.show_date <= ?'); params.push(filters.dateTo); }
  if (filters.status && filters.status !== 'ALL') { clauses.push('s.status = ?'); params.push(filters.status); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [countRow, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM showtimes s ${where}`, ...params),
    queryAll<{
      id: string; movie_id: string; movie_name: string; cinema_id: string; cinema_name: string;
      room_id: string; room_name: string; show_date: string; show_time: string; format: string;
      status: string; base_price: number; vip_price: number; sweetbox_price: number;
      rows_count: number; cols_count: number; sold_seats: number; pending_seats: number;
    }>(
      db,
      `SELECT s.id, s.movie_id, m.name AS movie_name, s.cinema_id, c.name AS cinema_name,
         s.room_id, r.name AS room_name, s.show_date, s.show_time, s.format, s.status,
         s.base_price, s.vip_price, s.sweetbox_price, r.rows_count, r.cols_count,
         (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id WHERE bs.showtime_id = s.id AND b.status = 'PAID') AS sold_seats,
         (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id WHERE bs.showtime_id = s.id AND b.status = 'PENDING' AND b.expires_at > datetime('now')) AS pending_seats
       FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id
       ${where} ORDER BY s.show_date DESC, s.show_time DESC, s.id DESC LIMIT ? OFFSET ?`,
      ...params, limit, (page - 1) * limit,
    ),
  ]);
  return {
    items: rows.map((r): AdminShowtimeListItem => {
      const base: AdminShowtimeListItem = {
        id: r.id, movieId: r.movie_id, movieName: r.movie_name, cinemaId: r.cinema_id, cinemaName: r.cinema_name,
        roomId: r.room_id, roomName: r.room_name, showDate: r.show_date, showTime: r.show_time, format: r.format,
        status: r.status, soldSeatsCount: Number(r.sold_seats ?? 0), pendingSeatsCount: Number(r.pending_seats ?? 0),
        totalSeats: r.rows_count * r.cols_count,
      };
      return isAdmin ? { ...base, basePrice: r.base_price, vipPrice: r.vip_price, sweetboxPrice: r.sweetbox_price } : base;
    }),
    page, limit, total: Number(countRow?.total ?? 0),
  };
}

export async function updateAdminShowtimeStatus(
  db: D1Database, id: string, status: 'OPEN' | 'CLOSED' | 'CANCELLED', reason: string | undefined, audit: AuditActorMeta,
): Promise<{ id: string; status: string }> {
  const prev = await queryFirst<{ id: string; status: string; room_id: string; movie_id: string; show_date: string; show_time: string }>(
    db, 'SELECT id, status, room_id, movie_id, show_date, show_time FROM showtimes WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
  if (status === 'CANCELLED') {
    if (!reason || reason.trim().length < 5) throw new ApiError(400, 'ADMIN_REASON_REQUIRED', 'Vui lòng nhập lý do hủy suất tối thiểu 5 ký tự');
    const active = await queryFirst<{ n: number }>(
      db, `SELECT COUNT(*) AS n FROM bookings WHERE showtime_id = ? AND (status = 'PAID' OR (status = 'PENDING' AND expires_at > datetime('now')))`, id,
    );
    if (Number(active?.n ?? 0) > 0) throw new ApiError(409, 'SHOWTIME_HAS_ACTIVE_BOOKINGS', 'Suất chiếu đang có vé đã thanh toán hoặc chờ thanh toán.');
  }
  if (status === 'OPEN' && prev.status !== 'OPEN') {
    const slotTs = `${prev.show_date} ${prev.show_time}`;
    const [updated] = await db.batch([
      db.prepare(
        `UPDATE showtimes SET status = 'OPEN'
         WHERE id = ? AND status <> 'OPEN' AND NOT EXISTS (
           SELECT 1 FROM showtimes s JOIN movies other ON other.id = s.movie_id JOIN movies cur ON cur.id = ?
           WHERE s.room_id = ? AND s.id <> ? AND s.status = 'OPEN'
             AND unixepoch(s.show_date || ' ' || s.show_time) < unixepoch(?) + (cur.duration + 15) * 60
             AND unixepoch(?) < unixepoch(s.show_date || ' ' || s.show_time) + (other.duration + 15) * 60
         )`,
      ).bind(id, prev.movie_id, prev.room_id, id, slotTs, slotTs),
      buildConditionalAuditLogStatement(
        db, { ...audit, action: 'SHOWTIME_STATUS_UPDATED', targetType: 'showtime', targetId: id, before: { status: prev.status }, after: { status: 'OPEN', reason: reason ?? null } },
        "EXISTS (SELECT 1 FROM showtimes WHERE id = ? AND status = 'OPEN')",
        [id],
      ),
    ]);
    if (Number(updated.meta.changes ?? 0) !== 1) throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Không thể mở lại vì suất chiếu bị chồng giờ với suất OPEN khác.');
    return { id, status: 'OPEN' };
  }
  await db.batch([
    db.prepare('UPDATE showtimes SET status = ? WHERE id = ?').bind(status, id),
    buildAuditLogStatement(db, { ...audit, action: 'SHOWTIME_STATUS_UPDATED', targetType: 'showtime', targetId: id, before: { status: prev.status }, after: { status, reason: reason ?? null } }),
  ]);
  return { id, status };
}
