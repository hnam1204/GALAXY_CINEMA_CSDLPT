import { queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';

export interface CreateShowtimeInput {
  movieId: string;
  cinemaId: string;
  roomId?: string;
  showDate: string;
  showTime: string;
  format: string;
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
}

export async function createAdminShowtime(db: D1Database, input: CreateShowtimeInput): Promise<{ id: string }> {
  const movie = await queryFirst<{ id: string }>(db, 'SELECT id FROM movies WHERE id = ? LIMIT 1', input.movieId);
  if (!movie) throw new ApiError(400, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim');
  let roomId = input.roomId;
  if (roomId) {
    const room = await queryFirst<{ id: string; cinema_id: string }>(db, 'SELECT id, cinema_id FROM rooms WHERE id = ? LIMIT 1', roomId);
    if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Không tìm thấy phòng chiếu');
    if (room.cinema_id !== input.cinemaId) throw new ApiError(400, 'ROOM_CINEMA_MISMATCH', 'Phòng chiếu không thuộc rạp đã chọn');
  } else {
    const room = await queryFirst<{ id: string }>(db, 'SELECT id FROM rooms WHERE cinema_id = ? LIMIT 1', input.cinemaId);
    if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Rạp chưa có phòng chiếu');
    roomId = room.id;
  }
  const id = `st-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await db.prepare(
      `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
    ).bind(
      id, input.movieId, input.cinemaId, roomId, input.showDate, input.showTime, input.format,
      input.basePrice, input.vipPrice, input.sweetboxPrice,
    ).run();
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) {
      throw new ApiError(409, 'SHOWTIME_CONFLICT', 'Phòng đã có suất chiếu trùng thời gian');
    }
    throw error;
  }
  return { id };
}
