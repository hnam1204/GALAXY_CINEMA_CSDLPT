import { queryAll } from '../lib/db';
import { parseVnShowtimeUtcMs } from '../lib/time';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export interface OverlapFilters {
  cinemaId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface OverlapSample {
  roomName: string;
  cinemaName: string;
  keepId: string;
  keepSlot: string;
  conflictId: string;
  conflictSlot: string;
  canClean: boolean;
}

export async function scanShowtimeOverlaps(db: D1Database, filters: OverlapFilters) {
  const clauses: string[] = ["s.status = 'OPEN'"];
  const params: unknown[] = [];
  if (filters.cinemaId) { clauses.push('s.cinema_id = ?'); params.push(filters.cinemaId); }
  if (filters.dateFrom) { clauses.push('s.show_date >= ?'); params.push(filters.dateFrom); }
  if (filters.dateTo) { clauses.push('s.show_date <= ?'); params.push(filters.dateTo); }

  const rows = await queryAll<{
    id: string; room_id: string; room_name: string; cinema_name: string;
    show_date: string; show_time: string; duration: number; active_bookings: number;
  }>(
    db,
    `SELECT s.id, s.room_id, r.name AS room_name, c.name AS cinema_name,
       s.show_date, s.show_time, m.duration,
       (SELECT COUNT(*) FROM bookings b WHERE b.showtime_id = s.id AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))) AS active_bookings
     FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id
     INNER JOIN rooms r ON r.id = s.room_id INNER JOIN cinemas c ON c.id = s.cinema_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY s.room_id, s.show_date, s.show_time, s.id`,
    ...params,
  );

  let totalOverlapPairs = 0;
  let protectedCount = 0;
  const cleanableIds: string[] = [];
  const cleanableSet = new Set<string>();
  const samples: OverlapSample[] = [];

  let prevRoom = '';
  let lastKept: { id: string; endMs: number; label: string } | null = null;

  for (const row of rows) {
    const startMs = parseVnShowtimeUtcMs(row.show_date, row.show_time);
    const endMs = startMs + (row.duration + 15) * 60_000;
    const label = `${row.show_date} ${row.show_time}`;
    if (row.room_id !== prevRoom) {
      prevRoom = row.room_id;
      lastKept = { id: row.id, endMs, label };
      continue;
    }
    if (lastKept && startMs < lastKept.endMs) {
      totalOverlapPairs += 1;
      const canClean = Number(row.active_bookings ?? 0) === 0;
      if (canClean) {
        if (!cleanableSet.has(row.id)) { cleanableSet.add(row.id); cleanableIds.push(row.id); }
      } else {
        protectedCount += 1;
        if (endMs > lastKept.endMs) lastKept = { id: row.id, endMs, label };
      }
      if (samples.length < 50) {
        samples.push({
          roomName: row.room_name, cinemaName: row.cinema_name,
          keepId: lastKept.id, keepSlot: lastKept.label,
          conflictId: row.id, conflictSlot: label, canClean,
        });
      }
    } else {
      lastKept = { id: row.id, endMs, label };
    }
  }

  return { totalOverlapPairs, cleanableCount: cleanableIds.length, protectedCount, cleanableIds, samples };
}

export async function cleanupShowtimeOverlaps(
  db: D1Database,
  filters: OverlapFilters,
  dryRun: boolean,
  audit: AuditActorMeta,
) {
  const scan = await scanShowtimeOverlaps(db, filters);
  if (dryRun || scan.cleanableIds.length === 0) {
    return {
      dryRun, totalOverlapPairs: scan.totalOverlapPairs,
      cleanedCount: dryRun ? 0 : 0, cleanableCount: scan.cleanableCount, protectedCount: scan.protectedCount,
    };
  }
  let cleanedCount = 0;
  for (let i = 0; i < scan.cleanableIds.length; i += 45) {
    const chunk = scan.cleanableIds.slice(i, i + 45);
    const ph = chunk.map(() => '?').join(', ');
    const res = await db.prepare(
      `UPDATE showtimes SET status = 'CANCELLED'
       WHERE id IN (${ph}) AND status = 'OPEN'
         AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = showtimes.id AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now'))))`,
    ).bind(...chunk).run();
    cleanedCount += Number(res.meta.changes ?? 0);
  }
  await buildAuditLogStatement(db, {
    ...audit, action: 'SHOWTIMES_OVERLAP_CLEANED', targetType: 'showtime', targetId: filters.cinemaId || 'all',
    after: { ...filters, cleanedCount, protectedCount: scan.protectedCount },
  }).run();
  return { dryRun: false, totalOverlapPairs: scan.totalOverlapPairs, cleanedCount, cleanableCount: scan.cleanableCount, protectedCount: scan.protectedCount };
}
