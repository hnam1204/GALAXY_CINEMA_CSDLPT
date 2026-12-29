import type { Hono } from 'hono';
import { z } from 'zod';
import { hasOrphanSeat } from '../../../src/shared/lib/seatRules';
import type { AppEnv } from '../lib/db';
import { ApiError, success } from '../lib/response';
import { optionalAuth } from '../middleware/auth';
import {
  getShowtimeSeatMap,
  holdSeatsAtomic,
  releaseSeatHold,
} from '../repositories/seatHoldRepository';

const holdSeatsSchema = z.object({
  seats: z
    .array(z.string().trim().regex(/^[A-Z]\d{1,2}$/, 'Mã ghế không hợp lệ'))
    .min(1, 'Vui lòng chọn ít nhất 1 ghế')
    .max(8, 'Mỗi lượt đặt tối đa 8 ghế'),
  holdToken: z.string().trim().min(8).max(128).optional(),
});

const releaseSchema = z.object({
  holdToken: z.string().trim().min(8).max(128),
});

export function registerSeatRoutes(app: Hono<AppEnv>) {
  app.get('/showtimes/:id/seats', async (context) => {
    const showtimeId = context.req.param('id');
    const holdToken = context.req.query('holdToken') || undefined;
    const seatMap = await getShowtimeSeatMap(context.env.DB, showtimeId, holdToken);
    if (!seatMap) {
      throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
    }
    return success(context, seatMap);
  });

  app.post('/showtimes/:id/seats/hold', optionalAuth, async (context) => {
    const showtimeId = context.req.param('id');
    let raw: unknown;
    try {
      raw = await context.req.json();
    } catch {
      throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
    }
    const parsed = holdSeatsSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Danh sách ghế không hợp lệ',
      );
    }

    const uniqueSeats = [...new Set(parsed.data.seats)];
    const holdToken = parsed.data.holdToken || crypto.randomUUID();
    const seatMap = await getShowtimeSeatMap(context.env.DB, showtimeId, holdToken);
    if (!seatMap) {
      throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
    }

    const validSeatSet = new Set(
      seatMap.rows.flatMap((r) => seatMap.cols.map((c) => `${r}${c}`)),
    );
    for (const seat of uniqueSeats) {
      if (!validSeatSet.has(seat)) {
        throw new ApiError(400, 'INVALID_SEAT', `Ghế ${seat} không tồn tại trong phòng chiếu`);
      }
    }

    const occupiedByOthers = new Set([...seatMap.soldSeats, ...seatMap.heldSeats]);
    for (const seat of uniqueSeats) {
      if (occupiedByOthers.has(seat)) {
        throw new ApiError(409, 'SEAT_UNAVAILABLE', `Ghế ${seat} đã có người giữ hoặc đặt`);
      }
    }

    if (hasOrphanSeat(seatMap.rows, seatMap.cols, occupiedByOthers, uniqueSeats)) {
      throw new ApiError(
        400,
        'ORPHAN_SEAT',
        'Không được để trống 1 ghế lẻ giữa hàng hoặc sát lối đi',
      );
    }

    const user = context.get('user');
    const result = await holdSeatsAtomic(context.env.DB, {
      showtimeId,
      seats: uniqueSeats,
      holdToken,
      userId: user?.id ?? null,
    });
    return success(context, result);
  });

  app.delete('/showtimes/:id/seats/hold', async (context) => {
    const showtimeId = context.req.param('id');
    const queryToken = context.req.query('holdToken');
    let token = queryToken || '';
    if (!token) {
      try {
        const body = await context.req.json();
        const parsed = releaseSchema.safeParse(body);
        if (parsed.success) token = parsed.data.holdToken;
      } catch {
        token = '';
      }
    }
    if (!token) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Thiếu holdToken');
    }
    await releaseSeatHold(context.env.DB, showtimeId, token);
    return success(context, { released: true });
  });
}
