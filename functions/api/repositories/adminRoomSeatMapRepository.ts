import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { assertSeatCodesExist } from '../lib/seatValidation';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildAuditLogStatement } from './auditLogRepository';
import { parseDisabledSeats, parseSeatConfig } from './seatHoldQueryRepository';
import type { RoomSeatConfig } from './seatHoldTypes';

export async function updateAdminRoomSeatMap(
  db: D1Database,
  roomId: string,
  input: { disabledSeats?: string[]; seatConfig?: RoomSeatConfig | null },
  audit: AuditActorMeta,
): Promise<{ id: string; disabledSeats: string[]; seatConfig: RoomSeatConfig | null }> {
  const room = await queryFirst<{
    id: string; rows_count: number; cols_count: number; seat_config_json: string | null; disabled_seats_json: string | null;
  }>(db, 'SELECT id, rows_count, cols_count, seat_config_json, disabled_seats_json FROM rooms WHERE id = ? LIMIT 1', roomId);
  if (!room) throw new ApiError(404, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');

  const rows = Array.from({ length: room.rows_count }, (_, i) => String.fromCharCode(65 + i));
  const cols = Array.from({ length: room.cols_count }, (_, i) => i + 1);
  const rowSet = new Set(rows);

  const prevDisabled = parseDisabledSeats(room.disabled_seats_json);
  const prevConfig = parseSeatConfig(room.seat_config_json);
  const nextDisabled = input.disabledSeats !== undefined
    ? [...new Set(input.disabledSeats.map((s) => s.trim().toUpperCase()))].sort()
    : prevDisabled;
  if (nextDisabled.length > 0) assertSeatCodesExist(rows, cols, nextDisabled, 'INVALID_SEAT');
  const newlyDisabled = nextDisabled.filter((s) => !prevDisabled.includes(s));
  if (newlyDisabled.length > 0) {
    const active = await queryAll<{ seat_code: string }>(
      db,
      `SELECT DISTINCT bs.seat_code FROM booking_seats bs
       INNER JOIN bookings b ON b.id = bs.booking_id INNER JOIN showtimes s ON s.id = bs.showtime_id
       WHERE s.room_id = ? AND s.status IN ('OPEN', 'CLOSED') AND s.show_date >= date('now', '+7 hours')
         AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))`,
      roomId,
    );
    const conflict = newlyDisabled.find((s) => active.some((a) => a.seat_code === s));
    if (conflict) throw new ApiError(409, 'SEAT_HAS_ACTIVE_BOOKING', `Ghế ${conflict} đang có vé đã đặt hoặc chờ thanh toán, không thể khóa bảo trì.`);
  }

  let nextConfig = prevConfig;
  if (input.seatConfig !== undefined) {
    if (input.seatConfig === null) {
      nextConfig = null;
    } else {
      const vipRows = [...new Set(input.seatConfig.vipRows.map((r) => r.trim().toUpperCase()))].filter((r) => rowSet.has(r));
      const sweetboxRows = [...new Set(input.seatConfig.sweetboxRows.map((r) => r.trim().toUpperCase()))]
        .filter((r) => rowSet.has(r) && !vipRows.includes(r));
      nextConfig = { vipRows, sweetboxRows };
    }
  }

  await db.batch([
    db.prepare('UPDATE rooms SET seat_config_json = ?, disabled_seats_json = ? WHERE id = ?')
      .bind(nextConfig ? JSON.stringify(nextConfig) : null, JSON.stringify(nextDisabled), roomId),
    buildAuditLogStatement(db, {
      ...audit, action: 'ROOM_SEAT_MAP_UPDATED', targetType: 'room', targetId: roomId,
      before: { disabledSeatsCount: prevDisabled.length, seatConfig: prevConfig },
      after: { disabledSeatsCount: nextDisabled.length, disabledSeats: nextDisabled.slice(0, 20), seatConfig: nextConfig },
    }),
  ]);
  return { id: roomId, disabledSeats: nextDisabled, seatConfig: nextConfig };
}

export async function getAdminShowtimeSeatMap(db: D1Database, showtimeId: string) {
  const st = await queryFirst<{
    id: string; movie_name: string; cinema_name: string; room_name: string; show_date: string; show_time: string;
    format: string; status: string; rows_count: number; cols_count: number;
    seat_config_json: string | null; disabled_seats_json: string | null;
  }>(
    db,
    `SELECT s.id, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name,
            s.show_date, s.show_time, s.format, s.status, r.rows_count, r.cols_count,
            r.seat_config_json, r.disabled_seats_json
     FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id
     INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id
     WHERE s.id = ? LIMIT 1`,
    showtimeId,
  );
  if (!st) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');

  const [seatRows, holdRows] = await Promise.all([
    queryAll<{ seat_code: string; booking_code: string; status: string }>(
      db,
      `SELECT bs.seat_code, b.booking_code, b.status FROM booking_seats bs
       INNER JOIN bookings b ON b.id = bs.booking_id
       WHERE bs.showtime_id = ? AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))`,
      showtimeId,
    ),
    queryAll<{ seat_code: string }>(
      db,
      "SELECT seat_code FROM seat_holds WHERE showtime_id = ? AND expires_at > datetime('now')",
      showtimeId,
    ),
  ]);

  const rows = Array.from({ length: st.rows_count }, (_, i) => String.fromCharCode(65 + i));
  const cols = Array.from({ length: st.cols_count }, (_, i) => i + 1);
  const paidSeats = seatRows.filter((r) => r.status === 'PAID').map((r) => r.seat_code);
  const pendingSeats = seatRows.filter((r) => r.status === 'PENDING').map((r) => r.seat_code);
  const seatBookings = Object.fromEntries(seatRows.map((r) => [r.seat_code, r.booking_code]));
  const heldSeats = holdRows.map((r) => r.seat_code);
  const disabledSeats = parseDisabledSeats(st.disabled_seats_json);

  return {
    showtimeId: st.id, movieName: st.movie_name, cinemaName: st.cinema_name, roomName: st.room_name,
    showDate: st.show_date, showTime: st.show_time, format: st.format, status: st.status,
    rows, cols, totalSeats: st.rows_count * st.cols_count,
    paidSeats, pendingSeats, heldSeats, disabledSeats, seatBookings,
    seatConfig: parseSeatConfig(st.seat_config_json),
  };
}
