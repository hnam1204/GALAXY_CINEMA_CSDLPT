import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';
import { parseDisabledSeats, parseSeatConfig } from './seatHoldQueryRepository';
import type { RoomSeatConfig } from './seatHoldTypes';

export interface AdminCinemaItem {
  id: string; slug: string; name: string; region: string; address: string;
  lat: number | null; lng: number | null; isActive: boolean; roomsCount: number; openShowtimesCount: number;
}
export interface AdminRoomItem {
  id: string; cinemaId: string; name: string; format: string; rowsCount: number; colsCount: number; totalSeats: number;
  disabledSeats: string[]; seatConfig: RoomSeatConfig | null;
}

const ACTIVE_BOOKING_SQL = (col: 'cinema_id' | 'room_id') =>
  `SELECT COUNT(*) AS n FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
   WHERE s.${col} = ? AND s.status IN ('OPEN', 'CLOSED') AND s.show_date >= date('now', '+7 hours')
     AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))`;

export async function listAdminCinemas(db: D1Database): Promise<AdminCinemaItem[]> {
  const rows = await queryAll<{
    id: string; slug: string; name: string; region: string; address: string;
    lat: number | null; lng: number | null; is_active: number; rooms_count: number; open_showtimes: number;
  }>(
    db,
    `SELECT c.id, c.slug, c.name, c.region, c.address, c.lat, c.lng, c.is_active,
       (SELECT COUNT(*) FROM rooms r WHERE r.cinema_id = c.id) AS rooms_count,
       (SELECT COUNT(*) FROM showtimes s WHERE s.cinema_id = c.id AND s.status = 'OPEN') AS open_showtimes
     FROM cinemas c ORDER BY c.region, c.name`,
  );
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, region: r.region, address: r.address, lat: r.lat, lng: r.lng,
    isActive: r.is_active === 1, roomsCount: Number(r.rooms_count ?? 0), openShowtimesCount: Number(r.open_showtimes ?? 0),
  }));
}

export async function createAdminCinema(
  db: D1Database, input: { slug: string; name: string; region: string; address: string; lat?: number | null; lng?: number | null; isActive: boolean }, audit: AuditActorMeta,
): Promise<{ id: string; slug: string }> {
  const id = `glx-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await db.batch([
      db.prepare('INSERT INTO cinemas (id, slug, name, region, address, lat, lng, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, input.slug, input.name, input.region, input.address, input.lat ?? null, input.lng ?? null, input.isActive ? 1 : 0),
      buildAuditLogStatement(db, { ...audit, action: 'CINEMA_CREATED', targetType: 'cinema', targetId: id, after: { id, slug: input.slug, name: input.name, region: input.region } }),
    ]);
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) throw new ApiError(409, 'CINEMA_SLUG_EXISTS', 'Slug cụm rạp đã tồn tại');
    throw error;
  }
  return { id, slug: input.slug };
}

export async function updateAdminCinema(
  db: D1Database, id: string, input: Partial<{ name: string; region: string; address: string; lat: number | null; lng: number | null; isActive: boolean }>, audit: AuditActorMeta,
): Promise<{ id: string; updated: true }> {
  const prev = await queryFirst<{ id: string; name: string; region: string; address: string; lat: number | null; lng: number | null; is_active: number }>(
    db, 'SELECT id, name, region, address, lat, lng, is_active FROM cinemas WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'CINEMA_NOT_FOUND', 'Không tìm thấy cụm rạp');
  if (input.isActive === false) {
    const active = await queryFirst<{ n: number }>(db, ACTIVE_BOOKING_SQL('cinema_id'), id);
    if (Number(active?.n ?? 0) > 0) throw new ApiError(409, 'CINEMA_HAS_ACTIVE_BOOKINGS', 'Cụm rạp đang có suất chiếu đã phát sinh đơn đặt vé.');
  }
  const nextActive = input.isActive !== undefined ? (input.isActive ? 1 : 0) : prev.is_active;
  await db.batch([
    db.prepare('UPDATE cinemas SET name = ?, region = ?, address = ?, lat = ?, lng = ?, is_active = ? WHERE id = ?')
      .bind(input.name ?? prev.name, input.region ?? prev.region, input.address ?? prev.address, input.lat !== undefined ? input.lat : prev.lat, input.lng !== undefined ? input.lng : prev.lng, nextActive, id),
    buildAuditLogStatement(db, { ...audit, action: 'CINEMA_UPDATED', targetType: 'cinema', targetId: id, before: { name: prev.name, isActive: prev.is_active === 1 }, after: { name: input.name ?? prev.name, isActive: nextActive === 1 } }),
  ]);
  return { id, updated: true };
}

export async function listAdminCinemaRooms(db: D1Database, cinemaId: string): Promise<AdminRoomItem[]> {
  const rows = await queryAll<{ id: string; cinema_id: string; name: string; format: string; rows_count: number; cols_count: number; disabled_seats_json: string | null; seat_config_json: string | null }>(
    db, 'SELECT id, cinema_id, name, format, rows_count, cols_count, disabled_seats_json, seat_config_json FROM rooms WHERE cinema_id = ? ORDER BY name, id', cinemaId,
  );
  return rows.map((r) => ({
    id: r.id, cinemaId: r.cinema_id, name: r.name, format: r.format, rowsCount: r.rows_count, colsCount: r.cols_count,
    totalSeats: r.rows_count * r.cols_count, disabledSeats: parseDisabledSeats(r.disabled_seats_json), seatConfig: parseSeatConfig(r.seat_config_json),
  }));
}

export async function createAdminRoom(
  db: D1Database, input: { cinemaId: string; name: string; format: string; rowsCount: number; colsCount: number }, audit: AuditActorMeta,
): Promise<AdminRoomItem> {
  const cinema = await queryFirst<{ id: string }>(db, 'SELECT id FROM cinemas WHERE id = ? LIMIT 1', input.cinemaId);
  if (!cinema) throw new ApiError(404, 'CINEMA_NOT_FOUND', 'Không tìm thấy cụm rạp');
  const id = `room-${crypto.randomUUID().slice(0, 8)}`;
  await db.batch([
    db.prepare('INSERT INTO rooms (id, cinema_id, name, format, rows_count, cols_count) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, input.cinemaId, input.name, input.format, input.rowsCount, input.colsCount),
    buildAuditLogStatement(db, { ...audit, action: 'ROOM_CREATED', targetType: 'room', targetId: id, after: { id, ...input } }),
  ]);
  return { id, ...input, totalSeats: input.rowsCount * input.colsCount, disabledSeats: [], seatConfig: null };
}

export async function updateAdminRoom(
  db: D1Database, id: string, input: Partial<{ name: string; format: string; rowsCount: number; colsCount: number }>, audit: AuditActorMeta,
): Promise<{ id: string; updated: true }> {
  const prev = await queryFirst<{ id: string; name: string; format: string; rows_count: number; cols_count: number }>(
    db, 'SELECT id, name, format, rows_count, cols_count FROM rooms WHERE id = ? LIMIT 1', id,
  );
  if (!prev) throw new ApiError(404, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');
  const structural = (input.format !== undefined && input.format !== prev.format) || (input.rowsCount !== undefined && input.rowsCount !== prev.rows_count) || (input.colsCount !== undefined && input.colsCount !== prev.cols_count);
  if (structural) {
    const active = await queryFirst<{ n: number }>(db, ACTIVE_BOOKING_SQL('room_id'), id);
    if (Number(active?.n ?? 0) > 0) throw new ApiError(409, 'ROOM_HAS_ACTIVE_BOOKINGS', 'Không thể đổi cấu trúc hoặc định dạng phòng đang có vé đã bán/đang chờ.');
  }
  await db.batch([
    db.prepare('UPDATE rooms SET name = ?, format = ?, rows_count = ?, cols_count = ? WHERE id = ?')
      .bind(input.name ?? prev.name, input.format ?? prev.format, input.rowsCount ?? prev.rows_count, input.colsCount ?? prev.cols_count, id),
    buildAuditLogStatement(db, { ...audit, action: 'ROOM_UPDATED', targetType: 'room', targetId: id, before: { name: prev.name, format: prev.format, rowsCount: prev.rows_count, colsCount: prev.cols_count }, after: { name: input.name ?? prev.name, format: input.format ?? prev.format, rowsCount: input.rowsCount ?? prev.rows_count, colsCount: input.colsCount ?? prev.cols_count } }),
  ]);
  return { id, updated: true };
}