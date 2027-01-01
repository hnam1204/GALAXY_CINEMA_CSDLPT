import { queryAll, queryFirst } from '../lib/db';
import type { ComboCatalogRow, SeatPriceConfig, VoucherRecord } from '../lib/bookingPricing';
import { ApiError } from '../lib/response';
import { isShowtimeBookable } from '../lib/time';

interface ShowtimeBookingRow {
  base_price: number;
  vip_price: number;
  sweetbox_price: number;
  show_date: string;
  show_time: string;
  showtime_status: string;
  movie_status: 'showing' | 'comingSoon';
  movie_is_ended: number;
  cinema_is_active: number;
}

export async function assertBookableShowtime(db: D1Database, showtimeId: string): Promise<SeatPriceConfig> {
  const row = await queryFirst<ShowtimeBookingRow>(
    db,
    `SELECT s.base_price, s.vip_price, s.sweetbox_price, s.show_date, s.show_time,
            s.status AS showtime_status, m.status AS movie_status, m.is_ended AS movie_is_ended, c.is_active AS cinema_is_active
     FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id WHERE s.id = ? LIMIT 1`,
    showtimeId,
  );
  if (!row) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
  if (row.movie_is_ended === 1 || row.movie_status !== 'showing') {
    throw new ApiError(400, 'MOVIE_NOT_SHOWING', 'Phim đã ngừng chiếu hoặc chưa mở bán');
  }
  if (row.cinema_is_active !== 1) {
    throw new ApiError(400, 'CINEMA_INACTIVE', 'Cụm rạp đang tạm ngưng hoạt động');
  }
  if (row.showtime_status !== 'OPEN' || !isShowtimeBookable(row.show_date, row.show_time)) {
    throw new ApiError(400, 'SHOWTIME_CLOSED', 'Suất chiếu đã đóng bán hoặc đã quá giờ');
  }
  return { basePrice: row.base_price, vipPrice: row.vip_price, sweetboxPrice: row.sweetbox_price };
}

export async function loadShowtimePrices(
  db: D1Database,
  showtimeId: string,
): Promise<SeatPriceConfig | null> {
  try {
    return await assertBookableShowtime(db, showtimeId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function loadActiveCombos(db: D1Database): Promise<ComboCatalogRow[]> {
  return queryAll<ComboCatalogRow>(db, 'SELECT id, name, price FROM combos WHERE is_active = 1');
}

export async function findVoucherByCode(
  db: D1Database,
  code: string,
): Promise<VoucherRecord | null> {
  return queryFirst<VoucherRecord>(
    db,
    `SELECT code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active, owner_user_id, max_discount
     FROM vouchers WHERE upper(code) = upper(?) LIMIT 1`,
    code,
  );
}

export async function assertVoucherNotUsedByUser(
  db: D1Database,
  userId: string,
  voucherCode: string,
): Promise<void> {
  const row = await queryFirst<{ id: string }>(
    db,
    `SELECT id FROM bookings
     WHERE user_id = ? AND upper(voucher_code) = upper(?)
       AND (status = 'PAID' OR (status = 'PENDING' AND expires_at > datetime('now'))) LIMIT 1`,
    userId,
    voucherCode,
  );
  if (row) throw new ApiError(400, 'VOUCHER_ALREADY_USED', 'Mã khuyến mãi đã được tài khoản sử dụng');
}


export { createPendingBookingAtomic } from './bookingCreationRepository';
