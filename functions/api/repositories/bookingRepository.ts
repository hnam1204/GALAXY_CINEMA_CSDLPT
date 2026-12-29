import { queryAll, queryFirst } from '../lib/db';
import type {
  BookingQuote,
  ComboCatalogRow,
  SeatPriceConfig,
  VoucherRecord,
} from '../lib/bookingPricing';
import { ApiError } from '../lib/response';
import { cleanupExpiredSeats } from './seatHoldRepository';

export async function loadShowtimePrices(
  db: D1Database,
  showtimeId: string,
): Promise<SeatPriceConfig | null> {
  const row = await queryFirst<{ base_price: number; vip_price: number; sweetbox_price: number }>(
    db,
    "SELECT base_price, vip_price, sweetbox_price FROM showtimes WHERE id = ? AND status = 'OPEN' LIMIT 1",
    showtimeId,
  );
  if (!row) return null;
  return {
    basePrice: row.base_price,
    vipPrice: row.vip_price,
    sweetboxPrice: row.sweetbox_price,
  };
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
    `SELECT code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active
     FROM vouchers WHERE upper(code) = upper(?) LIMIT 1`,
    code,
  );
}

export async function assertValidHold(
  db: D1Database,
  showtimeId: string,
  holdToken: string,
  seats: string[],
): Promise<void> {
  await cleanupExpiredSeats(db);
  const heldRows = await queryAll<{ seat_code: string }>(
    db,
    "SELECT seat_code FROM seat_holds WHERE showtime_id = ? AND hold_token = ? AND expires_at > datetime('now')",
    showtimeId,
    holdToken,
  );
  const heldSet = new Set(heldRows.map((r) => r.seat_code));
  if (seats.some((s) => !heldSet.has(s))) {
    throw new ApiError(
      409,
      'HOLD_EXPIRED',
      'Phiên giữ ghế đã hết hạn hoặc không khớp. Vui lòng chọn ghế lại.',
    );
  }
}

export async function createPendingBookingAtomic(
  db: D1Database,
  input: {
    id: string;
    bookingCode: string;
    userId: string | null;
    showtimeId: string;
    holdToken: string;
    paymentMethod: string;
    quote: BookingQuote;
  },
): Promise<{ expiresAt: string }> {
  const { quote } = input;
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO bookings (
           id, booking_code, user_id, showtime_id, subtotal, voucher_code, voucher_discount,
           stars_used, stars_discount, total_amount, payment_method, status, expires_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', datetime('now', '+8 minutes'))`,
      )
      .bind(
        input.id,
        input.bookingCode,
        input.userId,
        input.showtimeId,
        quote.subtotal,
        quote.voucherCode,
        quote.voucherDiscount,
        quote.starsUsed,
        quote.starsDiscount,
        quote.totalAmount,
        input.paymentMethod,
      ),
    ...quote.seatItems.map((s) =>
      db
        .prepare(
          'INSERT INTO booking_seats (id, booking_id, showtime_id, seat_code, seat_type, price) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(crypto.randomUUID(), input.id, input.showtimeId, s.seatCode, s.seatType, s.price),
    ),
    ...quote.comboItems.map((c) =>
      db
        .prepare(
          'INSERT INTO booking_combos (id, booking_id, combo_id, quantity, unit_price) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(crypto.randomUUID(), input.id, c.comboId, c.quantity, c.unitPrice),
    ),
    db
      .prepare('DELETE FROM seat_holds WHERE showtime_id = ? AND hold_token = ?')
      .bind(input.showtimeId, input.holdToken),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (/UNIQUE/i.test(msg)) {
      throw new ApiError(409, 'SEAT_UNAVAILABLE', 'Ghế bạn chọn đã có người đặt');
    }
    throw error;
  }

  const row = await queryFirst<{ expires_at: string }>(
    db,
    'SELECT expires_at FROM bookings WHERE id = ? LIMIT 1',
    input.id,
  );
  return { expiresAt: row?.expires_at ?? new Date(Date.now() + 8 * 60_000).toISOString() };
}
