import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { parseVnShowtimeUtcMs } from '../lib/time';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export interface BatchShowtimeInput {
  movieId: string; cinemaId: string; roomId: string;
  dates: string[]; times: string[]; format: string; basePrice: number;
  vipPrice?: number; sweetboxPrice?: number; skipConflicts: boolean;
}
export interface BatchConflictItem { showDate: string; showTime: string; reason: string; }

const CLEANUP_MIN = 15;
const CONFLICT_SQL = `SELECT 1 FROM showtimes s JOIN movies other ON other.id = s.movie_id
  WHERE s.room_id = ? AND s.status = 'OPEN'
    AND unixepoch(s.show_date || ' ' || s.show_time) < unixepoch(?) + (m.duration + 15) * 60
    AND unixepoch(?) < unixepoch(s.show_date || ' ' || s.show_time) + (other.duration + 15) * 60`;

function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

export async function createAdminShowtimesBatch(
  db: D1Database, input: BatchShowtimeInput, audit: AuditActorMeta,
): Promise<{ createdCount: number; skippedConflicts: BatchConflictItem[] }> {
  const uniqueDates = [...new Set(input.dates)].sort();
  const uniqueTimes = [...new Set(input.times)].sort();
  if (uniqueDates.length * uniqueTimes.length > 100) throw new ApiError(400, 'BATCH_LIMIT_EXCEEDED', 'Mỗi lượt lập lịch hàng loạt tối đa 100 suất chiếu');
  const [movie, room] = await Promise.all([
    queryFirst<{ id: string; duration: number; is_ended: number }>(db, 'SELECT id, duration, is_ended FROM movies WHERE id = ? LIMIT 1', input.movieId),
    queryFirst<{ id: string; cinema_id: string; cinema_active: number }>(
      db, 'SELECT r.id, r.cinema_id, c.is_active AS cinema_active FROM rooms r INNER JOIN cinemas c ON c.id = r.cinema_id WHERE r.id = ? LIMIT 1', input.roomId,
    ),
  ]);
  if (!movie) throw new ApiError(400, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim');
  if (movie.is_ended === 1) throw new ApiError(400, 'MOVIE_NOT_SHOWING', 'Phim đã ngừng chiếu, không thể lập lịch hàng loạt');
  if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');
  if (room.cinema_id !== input.cinemaId) throw new ApiError(400, 'ROOM_CINEMA_MISMATCH', 'Phòng chiếu không thuộc rạp đã chọn');
  if (room.cinema_active !== 1) throw new ApiError(400, 'CINEMA_INACTIVE', 'Cụm rạp đang tạm đóng, không thể lập lịch hàng loạt');

  const existing = await queryAll<{ show_date: string; show_time: string; duration: number }>(
    db, `SELECT s.show_date, s.show_time, m.duration FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id
         WHERE s.room_id = ? AND s.status = 'OPEN' AND s.show_date >= ? AND s.show_date <= ?`,
    input.roomId, shiftDate(uniqueDates[0], -1), shiftDate(uniqueDates[uniqueDates.length - 1], 1),
  );
  const occupied = existing.map((e) => {
    const start = parseVnShowtimeUtcMs(e.show_date, e.show_time);
    return { start, end: start + (e.duration + CLEANUP_MIN) * 60_000, label: `${e.show_date} ${e.show_time}` };
  });
  const toCreate: { id: string; showDate: string; showTime: string }[] = [];
  const skippedConflicts: BatchConflictItem[] = [];
  const durMs = (movie.duration + CLEANUP_MIN) * 60_000;
  for (const showDate of uniqueDates) {
    for (const showTime of uniqueTimes) {
      const start = parseVnShowtimeUtcMs(showDate, showTime);
      const clash = occupied.find((o) => o.start < start + durMs && start < o.end);
      if (clash) skippedConflicts.push({ showDate, showTime, reason: `Chồng giờ với suất ${clash.label}` });
      else { occupied.push({ start, end: start + durMs, label: `${showDate} ${showTime}` }); toCreate.push({ id: `st-${crypto.randomUUID().slice(0, 8)}`, showDate, showTime }); }
    }
  }
  if (!input.skipConflicts && skippedConflicts.length > 0) {
    throw new ApiError(409, 'SHOWTIME_CONFLICT', `Có ${skippedConflicts.length} suất bị chồng giờ chiếu/dọn phòng`, skippedConflicts);
  }
  if (toCreate.length === 0) return { createdCount: 0, skippedConflicts };

  const vipPrice = input.vipPrice ?? input.basePrice + 20_000;
  const sweetboxPrice = input.sweetboxPrice ?? input.basePrice + 35_000;
  if (!input.skipConflicts) {
    const stmts: D1PreparedStatement[] = toCreate.map((slot) => {
      const ts = `${slot.showDate} ${slot.showTime}`;
      return db.prepare(
        `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
         SELECT CASE WHEN m.is_ended = 0 AND c.is_active = 1 AND NOT EXISTS (${CONFLICT_SQL}) THEN ? ELSE NULL END,
           m.id, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN'
         FROM movies m INNER JOIN cinemas c ON c.id = ? WHERE m.id = ?`,
      ).bind(input.roomId, ts, ts, slot.id, input.cinemaId, input.roomId, slot.showDate, slot.showTime, input.format, input.basePrice, vipPrice, sweetboxPrice, input.cinemaId, input.movieId);
    });
    stmts.push(buildAuditLogStatement(db, {
      ...audit, action: 'SHOWTIMES_BATCH_CREATED', targetType: 'showtime', targetId: input.roomId,
      after: { movieId: input.movieId, cinemaId: input.cinemaId, roomId: input.roomId, createdCount: toCreate.length, skippedCount: 0 },
    }));
    try {
      const results = await db.batch(stmts);
      return { createdCount: results.slice(0, toCreate.length).reduce((acc, r) => acc + Number(r.meta.changes ?? 0), 0), skippedConflicts };
    } catch (error) {
      if (error instanceof Error && /NOT NULL|UNIQUE/i.test(error.message)) {
        throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Phát hiện suất chiếu chồng giờ khi lưu, toàn bộ lượt lập lịch đã được hoàn tác.');
      }
      throw error;
    }
  }
  const results = await db.batch(toCreate.map((slot) => {
    const ts = `${slot.showDate} ${slot.showTime}`;
    return db.prepare(
      `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
       SELECT ?, m.id, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN' FROM movies m INNER JOIN cinemas c ON c.id = ?
       WHERE m.id = ? AND m.is_ended = 0 AND c.is_active = 1 AND NOT EXISTS (${CONFLICT_SQL})`,
    ).bind(slot.id, input.cinemaId, input.roomId, slot.showDate, slot.showTime, input.format, input.basePrice, vipPrice, sweetboxPrice, input.cinemaId, input.movieId, input.roomId, ts, ts);
  }));
  let createdCount = 0;
  results.forEach((r, idx) => {
    if (Number(r.meta.changes ?? 0) === 1) createdCount += 1;
    else skippedConflicts.push({ showDate: toCreate[idx].showDate, showTime: toCreate[idx].showTime, reason: 'Chồng giờ chiếu hoặc trạng thái rạp/phim đã thay đổi' });
  });
  if (createdCount > 0) {
    await buildAuditLogStatement(db, {
      ...audit, action: 'SHOWTIMES_BATCH_CREATED', targetType: 'showtime', targetId: input.roomId,
      after: { movieId: input.movieId, cinemaId: input.cinemaId, roomId: input.roomId, createdCount, skippedCount: skippedConflicts.length },
    }).run();
  }
  return { createdCount, skippedConflicts };
}
