import { queryAll, queryFirst } from '../lib/db';
import { isShowtimeBookable } from '../lib/time';
import type { RoomSeatConfig, ShowtimeSeatMap } from './seatHoldTypes';

interface ShowtimeRoomRow {
  id: string; format: string; room_name: string; rows_count: number; cols_count: number;
  base_price: number; vip_price: number; sweetbox_price: number; status: string;
  movie_status: 'showing' | 'comingSoon'; movie_is_ended: number; cinema_is_active: number;
  show_date: string; show_time: string; seat_config_json: string | null; disabled_seats_json: string | null;
}

export function parseSeatConfig(raw: string | null | undefined): RoomSeatConfig | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { vipRows?: unknown; sweetboxRows?: unknown };
    if (!parsed || typeof parsed !== 'object') return null;
    const vipRows = Array.isArray(parsed.vipRows) ? parsed.vipRows.filter((x): x is string => typeof x === 'string') : [];
    const sweetboxRows = Array.isArray(parsed.sweetboxRows) ? parsed.sweetboxRows.filter((x): x is string => typeof x === 'string') : [];
    return { vipRows, sweetboxRows };
  } catch { return null; }
}

export function parseDisabledSeats(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export async function getShowtimeSeatMap(
  db: D1Database,
  showtimeId: string,
  myHoldToken?: string,
  userId?: string,
): Promise<ShowtimeSeatMap | null> {
  const st = await queryFirst<ShowtimeRoomRow>(
    db,
    `SELECT s.id, s.format, r.name AS room_name, r.rows_count, r.cols_count,
            r.seat_config_json, r.disabled_seats_json,
            s.base_price, s.vip_price, s.sweetbox_price,
            s.status, s.show_date, s.show_time, m.status AS movie_status,
            m.is_ended AS movie_is_ended, c.is_active AS cinema_is_active
     FROM showtimes s INNER JOIN rooms r ON r.id = s.room_id
     INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id
     WHERE s.id = ? LIMIT 1`,
    showtimeId,
  );
  if (!st || st.status !== 'OPEN' || st.movie_status !== 'showing' || st.movie_is_ended === 1
    || st.cinema_is_active !== 1 || !isShowtimeBookable(st.show_date, st.show_time)) return null;

  const [soldRows, holdRows] = await Promise.all([
    queryAll<{ seat_code: string }>(
      db,
      `SELECT bs.seat_code FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id
       WHERE bs.showtime_id = ?
         AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))`,
      showtimeId,
    ),
    queryAll<{ seat_code: string; hold_token: string; user_id: string | null }>(
      db,
      "SELECT seat_code, hold_token, user_id FROM seat_holds WHERE showtime_id = ? AND expires_at > datetime('now')",
      showtimeId,
    ),
  ]);

  const rows = Array.from({ length: st.rows_count }, (_, i) => String.fromCharCode(65 + i));
  const cols = Array.from({ length: st.cols_count }, (_, i) => i + 1);
  const isMine = (h: { hold_token: string; user_id: string | null }) =>
    (Boolean(myHoldToken) && h.hold_token === myHoldToken) || (Boolean(userId) && h.user_id === userId);
  const heldSeats = holdRows.filter((h) => !isMine(h)).map((h) => h.seat_code);
  const myHeldSeats = holdRows.filter(isMine).map((h) => h.seat_code);

  return {
    showtimeId: st.id, format: st.format, roomName: st.room_name, rows, cols,
    basePrice: st.base_price, vipPrice: st.vip_price, sweetboxPrice: st.sweetbox_price,
    soldSeats: soldRows.map((r) => r.seat_code), heldSeats, myHeldSeats,
    disabledSeats: parseDisabledSeats(st.disabled_seats_json),
    seatConfig: parseSeatConfig(st.seat_config_json),
  };
}
