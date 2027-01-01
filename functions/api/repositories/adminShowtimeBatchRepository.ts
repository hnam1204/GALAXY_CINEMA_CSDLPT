import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { parseVnShowtimeUtcMs } from '../lib/time';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export interface BatchShowtimeInput {
  movieId: string; cinemaId: string; roomId: string;
  dates: string[]; times: string[]; format: string; basePrice: number; skipConflicts: boolean;
}
export interface BatchConflictItem { showDate: string; showTime: string; reason: string; }

const CLEANUP_MIN = 15;
const DAY_MS = 86_400_000;
function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

export async function createAdminShowtimesBatch(
  db: D1Database, input: BatchShowtimeInput, audit: AuditActorMeta,
): Promise<{ createdCount: number; skippedConflicts: BatchConflictItem[] }> {
  const uniqueDates = [...new Set(input.dates)].sort();
  const uniqueTimes = [...new Set(input.times)].sort();
  if (uniqueDates.length * uniqueTimes.length > 100) {
    throw new ApiError(400, 'BATCH_LIMIT_EXCEEDED', 'Mỗi lượt lập lịch hàng loạt tối đa 100 suất chiếu');
  }
  const [movie, room] = await Promise.all([
    queryFirst<{ id: string; duration: number }>(db, 'SELECT id, duration FROM movies WHERE id = ? LIMIT 1', input.movieId),
    queryFirst<{ id: string; cinema_id: string }>(db, 'SELECT id, cinema_id FROM rooms WHERE id = ? LIMIT 1', input.roomId),
  ]);
  if (!movie) throw new ApiError(400, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim');
  if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');
  if (room.cinema_id !== input.cinemaId) throw new ApiError(400, 'ROOM_CINEMA_MISMATCH', 'Phòng chiếu không thuộc rạp đã chọn');

  const existing = await queryAll<{ show_date: string; show_time: string; duration: number }>(
    db,
    `SELECT s.show_date, s.show_time, m.duration FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id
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
      const end = start + durMs;
      const clash = occupied.find((o) => o.start < end && start < o.end);
      if (clash) skippedConflicts.push({ showDate, showTime, reason: `Chồng giờ với suất ${clash.label}` });
      else {
        occupied.push({ start, end, label: `${showDate} ${showTime}` });
        toCreate.push({ id: `st-${crypto.randomUUID().slice(0, 8)}`, showDate, showTime });
      }
    }
  }
  if (!input.skipConflicts && skippedConflicts.length > 0) {
    throw new ApiError(409, 'SHOWTIME_CONFLICT', `Có ${skippedConflicts.length} suất bị chồng giờ chiếu/dọn phòng`, skippedConflicts);
  }
  if (toCreate.length === 0) return { createdCount: 0, skippedConflicts };

  const vipPrice = input.basePrice + 20_000;
  const sweetboxPrice = input.basePrice + 35_000;
  const stmts: D1PreparedStatement[] = toCreate.map((slot) => {
    const ts = `${slot.showDate} ${slot.showTime}`;
    return db.prepare(
      `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
       SELECT ?, m.id, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN' FROM movies m
       WHERE m.id = ? AND NOT EXISTS (
         SELECT 1 FROM showtimes s JOIN movies other ON other.id = s.movie_id
         WHERE s.room_id = ? AND s.status = 'OPEN'
           AND unixepoch(s.show_date || ' ' || s.show_time) < unixepoch(?) + (m.duration + 15) * 60
           AND unixepoch(?) < unixepoch(s.show_date || ' ' || s.show_time) + (other.duration + 15) * 60
       )`,
    ).bind(slot.id, input.cinemaId, input.roomId, slot.showDate, slot.showTime, input.format, input.basePrice, vipPrice, sweetboxPrice, input.movieId, input.roomId, ts, ts);
  });
  stmts.push(buildAuditLogStatement(db, {
    ...audit, action: 'SHOWTIMES_BATCH_CREATED', targetType: 'showtime', targetId: input.roomId,
    after: { movieId: input.movieId, cinemaId: input.cinemaId, roomId: input.roomId, requestedCount: toCreate.length, skippedCount: skippedConflicts.length },
  }));
  const results = await db.batch(stmts);
  const createdCount = results.slice(0, toCreate.length).reduce((acc, r) => acc + Number(r.meta.changes ?? 0), 0);
  return { createdCount, skippedConflicts };
}
