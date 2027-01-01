import { parseJsonArray, queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import type { AuditActorMeta } from '../routes/adminRouteShared';
import { buildConditionalAuditLogStatement } from './auditLogRepository';
import { LIVE_STATUS_SQL, SEAT_SNAPSHOT_SQL } from './bookingLifecycleRepository';
import { sortSeatsNatural } from './adminOrderQueryRepository';
import type { AdminOrderDetail } from './adminOrderTypes';

export async function getAdminOrderDetail(db: D1Database, code: string, isAdmin: boolean): Promise<AdminOrderDetail> {
  const row = await queryFirst<{
    id: string; booking_code: string; status: string; movie_name: string; cinema_name: string;
    room_name: string; show_date: string; show_time: string; format: string; seat_snapshot: string | null;
    checked_in_at: string | null; checkin_note: string | null; created_at: string; paid_at: string | null;
    total_amount: number; voucher_code: string | null; discount_amount: number; stars_used: number;
    customer_name: string | null; customer_email: string | null; customer_phone: string | null;
  }>(
    db,
    `SELECT b.id, b.booking_code, ${LIVE_STATUS_SQL}, m.name AS movie_name, c.name AS cinema_name,
       r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at,
       b.checkin_note, b.created_at, b.paid_at, b.total_amount, b.voucher_code,
       (b.voucher_discount + b.stars_discount) AS discount_amount,
       b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
     FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
     INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id
     INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id
     WHERE b.booking_code = upper(?) LIMIT 1`,
    code,
  );
  if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
  const [seatRows, comboRows] = await Promise.all([
    queryAll<{ seat_code: string; price: number }>(db, 'SELECT seat_code, price FROM booking_seats WHERE booking_id = ?', row.id),
    queryAll<{ name: string; quantity: number; unit_price: number }>(
      db, 'SELECT c.name, bc.quantity, bc.unit_price FROM booking_combos bc INNER JOIN combos c ON c.id = bc.combo_id WHERE bc.booking_id = ?', row.id,
    ),
  ]);
  const seats = sortSeatsNatural(seatRows.length > 0 ? seatRows.map((s) => s.seat_code) : parseJsonArray<string>(row.seat_snapshot));
  if (!isAdmin) {
    return {
      id: row.id, bookingCode: row.booking_code, status: row.status, movieName: row.movie_name,
      cinemaName: row.cinema_name, roomName: row.room_name, showDate: row.show_date, showTime: row.show_time,
      format: row.format, seats, combos: comboRows.map((c) => ({ name: c.name, quantity: c.quantity })),
      checkedInAt: row.checked_in_at, createdAt: row.created_at,
    };
  }
  const combos = comboRows.map((c) => ({ name: c.name, quantity: c.quantity, unitPrice: c.unit_price }));
  const [txs, ledger] = await Promise.all([
    queryAll<{ id: string; sepay_tx_id: string | null; amount: number; expected_amount: number | null; discrepancy_amount: number; status: string; created_at: string; resolved_at: string | null }>(
      db, 'SELECT id, sepay_tx_id, amount, expected_amount, discrepancy_amount, status, created_at, resolved_at FROM payment_transactions WHERE booking_id = ? ORDER BY created_at DESC', row.id,
    ),
    queryAll<{ id: string; delta: number; type: string; created_at: string }>(
      db, 'SELECT id, delta, type, created_at FROM stars_ledger WHERE booking_id = ? ORDER BY created_at DESC', row.id,
    ),
  ]);
  const comboSubtotal = combos.reduce((sum, c) => sum + c.quantity * c.unitPrice, 0);
  const ticketSubtotal = seatRows.length > 0 ? seatRows.reduce((s, r) => s + r.price, 0) : Math.max(0, row.total_amount + row.discount_amount - comboSubtotal);

  return {
    id: row.id, bookingCode: row.booking_code, status: row.status, movieName: row.movie_name,
    cinemaName: row.cinema_name, roomName: row.room_name, showDate: row.show_date, showTime: row.show_time,
    format: row.format, seats, combos, checkedInAt: row.checked_in_at, checkinNote: row.checkin_note,
    createdAt: row.created_at, paidAt: row.paid_at, totalAmount: row.total_amount, ticketSubtotal, comboSubtotal,
    voucherCode: row.voucher_code, discountAmount: row.discount_amount, starsUsed: row.stars_used,
    customerName: row.customer_name, customerEmail: row.customer_email, customerPhone: row.customer_phone,
    paymentTransactions: txs.map((t) => ({ id: t.id, sepayTxId: t.sepay_tx_id, amount: t.amount, expectedAmount: t.expected_amount, discrepancyAmount: t.discrepancy_amount, status: t.status, createdAt: t.created_at, resolvedAt: t.resolved_at })),
    starsLedger: ledger.map((l) => ({ id: l.id, delta: l.delta, type: l.type, createdAt: l.created_at })),
  };
}

export async function adminCancelPendingOrder(db: D1Database, code: string, reason: string, audit: AuditActorMeta): Promise<{ bookingCode: string; status: 'CANCELLED' }> {
  const row = await queryFirst<{ id: string; booking_code: string; status: string }>(
    db, 'SELECT id, booking_code, status FROM bookings WHERE booking_code = upper(?) LIMIT 1', code,
  );
  if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
  if (row.status !== 'PENDING') throw new ApiError(409, 'BOOKING_NOT_PENDING', 'Chỉ có thể hủy đơn đang ở trạng thái chờ thanh toán');
  const [updated] = await db.batch([
    db.prepare(`UPDATE bookings SET status = 'CANCELLED', seat_snapshot = ${SEAT_SNAPSHOT_SQL} WHERE id = ? AND status = 'PENDING'`).bind(row.id),
    db.prepare(`DELETE FROM booking_seats WHERE booking_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'CANCELLED')`).bind(row.id, row.id),
    buildConditionalAuditLogStatement(
      db, { ...audit, action: 'ADMIN_BOOKING_CANCELLED', targetType: 'booking', targetId: row.booking_code, before: { status: 'PENDING' }, after: { status: 'CANCELLED', reason } },
      `EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'CANCELLED') AND NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'ADMIN_BOOKING_CANCELLED' AND target_id = ?)`,
      [row.id, row.booking_code],
    ),
  ]);
  if (updated.meta.changes !== 1) throw new ApiError(409, 'BOOKING_NOT_PENDING', 'Đơn không còn ở trạng thái chờ thanh toán');
  return { bookingCode: row.booking_code, status: 'CANCELLED' };
}

export async function adminRefundPaidOrder(
  db: D1Database, code: string, reason: string, refundReference: string | undefined, audit: AuditActorMeta,
): Promise<{ bookingCode: string; status: 'REFUNDED' }> {
  const row = await queryFirst<{ id: string; booking_code: string; status: string; checked_in_at: string | null }>(
    db, 'SELECT id, booking_code, status, checked_in_at FROM bookings WHERE booking_code = upper(?) LIMIT 1', code,
  );
  if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
  if (row.status !== 'PAID') throw new ApiError(409, 'BOOKING_NOT_PAID', 'Chỉ có thể hoàn vé đã thanh toán (PAID)');
  if (row.checked_in_at) throw new ApiError(409, 'BOOKING_ALREADY_CHECKED_IN', 'Không thể hoàn vé đã được soát vào rạp');
  const [updated] = await db.batch([
    db.prepare(`UPDATE bookings SET status = 'REFUNDED', seat_snapshot = ${SEAT_SNAPSHOT_SQL}, qr_token = NULL WHERE id = ? AND status = 'PAID' AND checked_in_at IS NULL`).bind(row.id),
    db.prepare(`DELETE FROM booking_seats WHERE booking_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'REFUNDED')`).bind(row.id, row.id),
    db.prepare(
      `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
       SELECT ?, user_id, booking_id, -SUM(delta), 'REFUND', 'refund:' || booking_id, MAX(expires_at)
       FROM stars_ledger WHERE booking_id = ? AND type = 'EARN'
         AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'REFUNDED')
       GROUP BY booking_id, user_id HAVING SUM(delta) > 0`,
    ).bind(crypto.randomUUID(), row.id, row.id),
    buildConditionalAuditLogStatement(
      db, { ...audit, action: 'ADMIN_BOOKING_REFUNDED', targetType: 'booking', targetId: row.booking_code, before: { status: 'PAID', checkedInAt: null }, after: { status: 'REFUNDED', reason, refundReference: refundReference ?? null } },
      `EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'REFUNDED') AND NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'ADMIN_BOOKING_REFUNDED' AND target_id = ?)`,
      [row.id, row.booking_code],
    ),
  ]);
  if (updated.meta.changes !== 1) {
    const latest = await queryFirst<{ status: string; checked_in_at: string | null }>(db, 'SELECT status, checked_in_at FROM bookings WHERE id = ? LIMIT 1', row.id);
    if (latest?.checked_in_at) throw new ApiError(409, 'BOOKING_ALREADY_CHECKED_IN', 'Vé đã được soát vào rạp nên không thể hoàn tiền.');
    throw new ApiError(409, 'BOOKING_NOT_PAID', 'Đơn hàng không còn ở trạng thái đã thanh toán.');
  }
  return { bookingCode: row.booking_code, status: 'REFUNDED' };
}
