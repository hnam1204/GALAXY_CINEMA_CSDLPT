import { queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { buildConditionalAuditLogStatement } from './auditLogRepository';
import type { AuditActorMeta } from '../routes/adminRouteShared';

export interface CreateShowtimeInput {
  movieId: string; cinemaId: string; roomId: string; showDate: string; showTime: string;
  format: string; basePrice: number; vipPrice: number; sweetboxPrice: number;
}

export async function createAdminShowtime(
  db: D1Database, input: CreateShowtimeInput, audit?: AuditActorMeta,
): Promise<{ id: string }> {
  const movie = await queryFirst<{ id: string }>(db, 'SELECT id FROM movies WHERE id = ? LIMIT 1', input.movieId);
  if (!movie) throw new ApiError(400, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim');
  const { roomId } = input;
  const room = await queryFirst<{ cinema_id: string }>(db, 'SELECT cinema_id FROM rooms WHERE id = ?', roomId);
  if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');
  if (room.cinema_id !== input.cinemaId) throw new ApiError(400, 'ROOM_CINEMA_MISMATCH', 'Phòng chiếu không thuộc rạp đã chọn');
  const id = `st-${crypto.randomUUID().slice(0, 8)}`;
  const insertStmt = db.prepare(
    `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
     SELECT ?, m.id, r.cinema_id, r.id, ?, ?, ?, ?, ?, ?, 'OPEN'
     FROM movies m JOIN rooms r ON r.id = ? AND r.cinema_id = ?
     WHERE m.id = ? AND NOT EXISTS (
       SELECT 1 FROM showtimes s JOIN movies other ON other.id = s.movie_id
       WHERE s.room_id = r.id AND s.status = 'OPEN'
         AND unixepoch(s.show_date || ' ' || s.show_time) < unixepoch(?) + (m.duration + 15) * 60
         AND unixepoch(?) < unixepoch(s.show_date || ' ' || s.show_time) + (other.duration + 15) * 60
     )`,
  ).bind(
    id, input.showDate, input.showTime, input.format, input.basePrice, input.vipPrice, input.sweetboxPrice,
    roomId, input.cinemaId, input.movieId, `${input.showDate} ${input.showTime}`, `${input.showDate} ${input.showTime}`,
  );
  try {
    const stmts: D1PreparedStatement[] = [insertStmt];
    if (audit) {
      stmts.push(buildConditionalAuditLogStatement(
        db,
        { ...audit, action: 'SHOWTIME_CREATED', targetType: 'showtime', targetId: id, after: { id, movieId: input.movieId, cinemaId: input.cinemaId, roomId: input.roomId, showDate: input.showDate, showTime: input.showTime, format: input.format } },
        'EXISTS (SELECT 1 FROM showtimes WHERE id = ?)',
        [id],
      ));
    }
    const [result] = await db.batch(stmts);
    if (result.meta.changes !== 1) throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Suất chiếu chồng giờ chiếu hoặc thời gian dọn phòng');
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Phòng đã có suất chiếu trùng thời gian');
    throw error;
  }
  return { id };
}
