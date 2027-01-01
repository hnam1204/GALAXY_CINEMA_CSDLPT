import { LIVE_STATUS_SQL } from './bookingLifecycleRepository';
import { parseJsonArray, queryAll } from '../lib/db';
export { addStarsLedgerEntry } from './starsLedgerRepository';
export { getUserRedeemedVouchers, redeemStarsForVoucher } from './starsRedeemRepository';
export type { RedeemedVoucherItem, RedeemStarsResult } from './starsRedeemRepository';

interface BookingRow {
  id: string; booking_code: string; movie_name: string; movie_poster: string;
  cinema_name: string; cinema_address: string; room_name: string | null;
  show_date: string; show_time: string; format: string; total_amount: number;
  discount_amount: number; stars_used: number; voucher_code: string | null;
  checked_in_at: string | null; expires_at: string | null; status: string;
  seat_snapshot: string | null; qr_token: string | null; created_at: string;
}

export interface MemberTicket {
  id: string; bookingCode: string; movieName: string; moviePoster: string;
  cinemaName: string; cinemaAddress: string; roomName: string; date: string;
  time: string; format: string; seats: string[]; combos: string[];
  totalAmount: number; discountAmount: number; starsUsed: number;
  voucherCode: string | null; checkedInAt: string | null; expiresAt: string | null;
  status: string; qrToken: string | null; createdAt: string;
}

export interface StarsLedgerEntry {
  id: string; bookingId: string | null; bookingCode: string | null; displayRef: string;
  delta: number; type: 'EARN' | 'REDEEM' | 'REFUND' | 'ADMIN_ADJUST';
  idempotencyKey: string; expiresAt: string | null; createdAt: string;
}

function buildDisplayRef(row: {
  type: 'EARN' | 'REDEEM' | 'REFUND' | 'ADMIN_ADJUST'; idempotency_key: string; booking_code: string | null; description?: string | null;
}): string {
  if (row.type === 'ADMIN_ADJUST') return row.description?.trim() || 'Điều chỉnh điểm bởi quản trị viên';
  if (row.idempotency_key.startsWith('welcome:')) return 'Quà chào mừng thành viên';
  if (row.idempotency_key.startsWith('voucher:')) return `Đổi E-Voucher ${row.idempotency_key.slice('voucher:'.length)}`;
  if (row.idempotency_key.startsWith('voucher-rollback:')) return `Hoàn điểm lỗi E-Voucher ${row.idempotency_key.slice('voucher-rollback:'.length)}`;
  if (row.booking_code) {
    if (row.type === 'REFUND') return `Hoàn tiền vé ${row.booking_code}`;
    if (row.type === 'REDEEM') return `Đổi điểm đặt vé ${row.booking_code}`;
    return `Đặt vé ${row.booking_code}`;
  }
  if (row.type === 'REFUND') return 'Hoàn điểm giao dịch';
  if (row.type === 'REDEEM') return 'Đổi điểm ưu đãi';
  return 'Tích điểm thành viên';
}

export async function getUserTickets(db: D1Database, userId: string, page = 1, limit = 30): Promise<MemberTicket[]> {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('Invalid ticket pagination');
  }
  const size = Math.min(limit, 50);
  const bookings = await queryAll<BookingRow>(
    db,
    `SELECT b.id, b.booking_code, m.name AS movie_name, m.image_portrait AS movie_poster,
            c.name AS cinema_name, c.address AS cinema_address, r.name AS room_name,
            s.show_date, s.show_time, s.format, b.total_amount, (b.voucher_discount + b.stars_discount) AS discount_amount,
            b.stars_used, b.voucher_code, b.checked_in_at, b.expires_at, ${LIVE_STATUS_SQL}, b.seat_snapshot, b.qr_token, b.created_at
     FROM bookings b
     INNER JOIN showtimes s ON s.id = b.showtime_id
     INNER JOIN movies m ON m.id = s.movie_id
     INNER JOIN cinemas c ON c.id = s.cinema_id
     LEFT JOIN rooms r ON r.id = s.room_id
     WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`,
    userId, size, (page - 1) * size,
  );
  if (bookings.length === 0) return [];
  const placeholders = bookings.map(() => '?').join(', ');
  const ids = bookings.map((b) => b.id);
  const [seats, combos] = await Promise.all([
    queryAll<{ booking_id: string; seat_code: string }>(
      db, `SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (${placeholders})`, ...ids,
    ),
    queryAll<{ booking_id: string; name: string; quantity: number }>(
      db, `SELECT bc.booking_id, cb.name, bc.quantity FROM booking_combos bc
           INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id IN (${placeholders})`, ...ids,
    ),
  ]);
  return bookings.map((b) => ({
    id: b.id, bookingCode: b.booking_code, movieName: b.movie_name, moviePoster: b.movie_poster,
    cinemaName: b.cinema_name, cinemaAddress: b.cinema_address || '', roomName: b.room_name || 'Phòng chiếu',
    date: b.show_date, time: b.show_time, format: b.format,
    seats: b.seat_snapshot ? parseJsonArray<string>(b.seat_snapshot) : seats.filter((s) => s.booking_id === b.id).map((s) => s.seat_code),
    combos: combos.filter((c) => c.booking_id === b.id).map((c) => `${c.quantity}x ${c.name}`),
    totalAmount: b.total_amount, discountAmount: b.discount_amount ?? 0, starsUsed: b.stars_used ?? 0,
    voucherCode: b.voucher_code, checkedInAt: b.checked_in_at, expiresAt: b.expires_at,
    status: b.status, qrToken: b.status === 'PAID' ? b.qr_token : null, createdAt: b.created_at,
  }));
}

export async function getUserStarsHistory(db: D1Database, userId: string, limit = 100): Promise<StarsLedgerEntry[]> {
  const safeLimit = Math.min(200, Math.max(1, Math.trunc(limit)));
  const rows = await queryAll<{
    id: string; booking_id: string | null; booking_code: string | null; delta: number;
    type: 'EARN' | 'REDEEM' | 'REFUND' | 'ADMIN_ADJUST'; idempotency_key: string; expires_at: string | null; created_at: string; description: string | null;
  }>(
    db,
    `SELECT sl.id, sl.booking_id, b.booking_code, sl.delta, sl.type, sl.idempotency_key, sl.expires_at, sl.created_at, sl.description
     FROM stars_ledger sl LEFT JOIN bookings b ON b.id = sl.booking_id
     WHERE sl.user_id = ? ORDER BY sl.created_at DESC, sl.rowid DESC LIMIT ?`,
    userId, safeLimit,
  );
  return rows.map((r) => ({
    id: r.id, bookingId: r.booking_id, bookingCode: r.booking_code,
    displayRef: buildDisplayRef(r), delta: r.delta, type: r.type,
    idempotencyKey: r.idempotency_key, expiresAt: r.expires_at, createdAt: r.created_at,
  }));
}
