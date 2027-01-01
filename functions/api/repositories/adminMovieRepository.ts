import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';

export type AdminMovieStatus = 'showing' | 'comingSoon' | 'ended';
export interface AdminMovieRecord {
  id: string; slug: string; name: string; age: string; duration: number; startDate: string; status: AdminMovieStatus;
  isFeatured: boolean; isImax: boolean; country: string; directors: string[]; actors: string[]; categories: string[]; producers: string[];
  imagePortrait: string; imageLandscape: string; trailer: string; description: string; openShowtimesCount: number;
}
export interface AdminMovieListFilters { page: number; limit: number; status?: string; isFeatured?: boolean; q?: string; }

type MovieRow = {
  id: string; slug: string; name: string; age: string; duration: number; start_date: string; status: 'showing' | 'comingSoon';
  is_ended: number; is_featured: number; is_imax: number; country: string;
  directors_json: string; actors_json: string; categories_json: string; producers_json: string;
  image_portrait: string; image_landscape: string; trailer: string; description: string; open_showtimes?: number;
};

const parseArr = (raw: string | null | undefined): string[] => {
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
};
const toJson = (arr?: string[]) => JSON.stringify((arr ?? []).map((s) => s.trim()).filter(Boolean));
export function normalizeMovieStatus(raw?: string): AdminMovieStatus | undefined {
  if (!raw || raw === 'ALL') return undefined;
  if (raw === 'coming_soon' || raw === 'comingSoon') return 'comingSoon';
  return raw === 'showing' || raw === 'ended' ? raw : undefined;
}
const toEffectiveStatus = (r: { status: 'showing' | 'comingSoon'; is_ended: number }): AdminMovieStatus => (r.is_ended === 1 ? 'ended' : r.status);

export async function listAdminMoviesPaginated(db: D1Database, filters: AdminMovieListFilters) {
  const page = Math.max(1, filters.page), limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [], params: unknown[] = [];
  const normStatus = normalizeMovieStatus(filters.status);
  if (normStatus === 'ended') clauses.push('m.is_ended = 1');
  else if (normStatus) { clauses.push('m.is_ended = 0 AND m.status = ?'); params.push(normStatus); }
  if (filters.isFeatured !== undefined) { clauses.push('m.is_featured = ?'); params.push(filters.isFeatured ? 1 : 0); }
  if (filters.q) { clauses.push('(lower(m.name) LIKE ? OR lower(m.slug) LIKE ?)'); const like = `%${filters.q.toLowerCase()}%`; params.push(like, like); }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [countRow, countsRow, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM movies m ${where}`, ...params),
    queryFirst<{ all_c: number; showing_c: number; coming_c: number; ended_c: number; feat_c: number }>(
      db,
      `SELECT COUNT(*) AS all_c, SUM(CASE WHEN is_ended = 0 AND status = 'showing' THEN 1 ELSE 0 END) AS showing_c, SUM(CASE WHEN is_ended = 0 AND status = 'comingSoon' THEN 1 ELSE 0 END) AS coming_c, SUM(CASE WHEN is_ended = 1 THEN 1 ELSE 0 END) AS ended_c, SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS feat_c FROM movies`,
    ),
    queryAll<MovieRow>(
      db,
      `SELECT m.id, m.slug, m.name, m.age, m.duration, m.start_date, m.status, m.is_ended, m.is_featured, m.is_imax, m.country, m.directors_json, m.actors_json, m.categories_json, m.producers_json, m.image_portrait, m.image_landscape, m.trailer, m.description, (SELECT COUNT(*) FROM showtimes s WHERE s.movie_id = m.id AND s.status = 'OPEN') AS open_showtimes FROM movies m ${where} ORDER BY m.is_featured DESC, m.start_date DESC, m.id DESC LIMIT ? OFFSET ?`,
      ...params, limit, (page - 1) * limit,
    ),
  ]);
  return {
    items: rows.map((r): AdminMovieRecord => ({
      id: r.id, slug: r.slug, name: r.name, age: r.age, duration: r.duration, startDate: r.start_date,
      status: toEffectiveStatus(r), isFeatured: r.is_featured === 1, isImax: r.is_imax === 1, country: r.country || '',
      directors: parseArr(r.directors_json), actors: parseArr(r.actors_json), categories: parseArr(r.categories_json), producers: parseArr(r.producers_json),
      imagePortrait: r.image_portrait, imageLandscape: r.image_landscape, trailer: r.trailer, description: r.description,
      openShowtimesCount: Number(r.open_showtimes ?? 0),
    })),
    page, limit, total: Number(countRow?.total ?? 0),
    statusCounts: {
      ALL: Number(countsRow?.all_c ?? 0), showing: Number(countsRow?.showing_c ?? 0),
      comingSoon: Number(countsRow?.coming_c ?? 0), ended: Number(countsRow?.ended_c ?? 0), featured: Number(countsRow?.feat_c ?? 0),
    },
  };
}

export interface AdminMovieWriteInput {
  slug: string; name: string; age: string; duration: number; startDate: string; status: AdminMovieStatus;
  isFeatured: boolean; isImax: boolean; country: string; directors: string[]; actors: string[]; categories: string[]; producers: string[];
  imagePortrait: string; imageLandscape: string; trailer: string; description: string;
}

export async function createAdminMovieFull(db: D1Database, input: AdminMovieWriteInput, audit: AuditActorMeta): Promise<{ id: string; slug: string }> {
  const id = crypto.randomUUID(), dbStatus = input.status === 'ended' ? 'showing' : input.status, isEnded = input.status === 'ended' ? 1 : 0;
  try {
    await db.batch([
      db.prepare(`INSERT INTO movies (id, slug, name, age, duration, start_date, status, is_ended, is_featured, is_imax, country, directors_json, actors_json, categories_json, producers_json, image_portrait, image_landscape, trailer, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, input.slug, input.name, input.age, input.duration, input.startDate, dbStatus, isEnded, input.isFeatured ? 1 : 0, input.isImax ? 1 : 0, input.country, toJson(input.directors), toJson(input.actors), toJson(input.categories), toJson(input.producers), input.imagePortrait, input.imageLandscape, input.trailer, input.description),
      buildAuditLogStatement(db, { ...audit, action: 'MOVIE_CREATED', targetType: 'movie', targetId: id, after: { id, slug: input.slug, name: input.name, status: input.status, isFeatured: input.isFeatured } }),
    ]);
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) throw new ApiError(409, 'MOVIE_SLUG_EXISTS', 'Slug phim đã tồn tại');
    throw error;
  }
  return { id, slug: input.slug };
}

export async function updateAdminMovie(db: D1Database, id: string, input: Partial<AdminMovieWriteInput>, audit: AuditActorMeta): Promise<{ id: string; updated: true }> {
  const prev = await queryFirst<MovieRow>(db, 'SELECT * FROM movies WHERE id = ? LIMIT 1', id);
  if (!prev) throw new ApiError(404, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim');
  const prevStatus = toEffectiveStatus(prev), nextStatus = input.status ?? prevStatus, nextDuration = input.duration ?? prev.duration;
  if (nextStatus === 'ended') {
    const open = await queryFirst<{ n: number }>(db, "SELECT COUNT(*) AS n FROM showtimes WHERE movie_id = ? AND status = 'OPEN' AND show_date >= date('now', '+7 hours')", id);
    if (Number(open?.n ?? 0) > 0) throw new ApiError(409, 'MOVIE_HAS_OPEN_SHOWTIMES', 'Phim vẫn còn suất chiếu đang mở bán. Vui lòng đóng suất trước khi ngừng chiếu.');
  }
  if (nextDuration > prev.duration) {
    const clash = await queryFirst<{ id: string }>(
      db,
      `SELECT s1.id FROM showtimes s1 JOIN showtimes s2 ON s2.room_id = s1.room_id AND s2.id <> s1.id AND s2.status = 'OPEN'
       WHERE s1.movie_id = ? AND s1.status = 'OPEN' AND s1.show_date >= date('now', '+7 hours')
         AND unixepoch(s2.show_date || ' ' || s2.show_time) >= unixepoch(s1.show_date || ' ' || s1.show_time)
         AND unixepoch(s2.show_date || ' ' || s2.show_time) < unixepoch(s1.show_date || ' ' || s1.show_time) + (? + 15) * 60 LIMIT 1`,
      id, nextDuration,
    );
    if (clash) throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Tăng thời lượng phim sẽ gây chồng giờ suất chiếu hiện có.');
  }
  const dbStatus = nextStatus === 'ended' ? prev.status : nextStatus, nextEnded = nextStatus === 'ended' ? 1 : 0;
  const nextFeat = input.isFeatured !== undefined ? (input.isFeatured ? 1 : 0) : prev.is_featured;
  const nextImax = input.isImax !== undefined ? (input.isImax ? 1 : 0) : prev.is_imax;
  await db.batch([
    db.prepare(`UPDATE movies SET name = ?, age = ?, duration = ?, start_date = ?, status = ?, is_ended = ?, is_featured = ?, is_imax = ?, country = ?, directors_json = ?, actors_json = ?, categories_json = ?, producers_json = ?, image_portrait = ?, image_landscape = ?, trailer = ?, description = ? WHERE id = ?`)
      .bind(input.name ?? prev.name, input.age ?? prev.age, nextDuration, input.startDate ?? prev.start_date, dbStatus, nextEnded, nextFeat, nextImax, input.country ?? prev.country, input.directors ? toJson(input.directors) : prev.directors_json, input.actors ? toJson(input.actors) : prev.actors_json, input.categories ? toJson(input.categories) : prev.categories_json, input.producers ? toJson(input.producers) : prev.producers_json, input.imagePortrait ?? prev.image_portrait, input.imageLandscape ?? prev.image_landscape, input.trailer ?? prev.trailer, input.description ?? prev.description, id),
    buildAuditLogStatement(db, { ...audit, action: 'MOVIE_UPDATED', targetType: 'movie', targetId: id, before: { name: prev.name, status: prevStatus, duration: prev.duration, isFeatured: prev.is_featured === 1 }, after: { name: input.name ?? prev.name, status: nextStatus, duration: nextDuration, isFeatured: nextFeat === 1 } }),
  ]);
  return { id, updated: true };
}
