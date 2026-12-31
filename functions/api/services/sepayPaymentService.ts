import { queryAll } from '../lib/db';
import { getTierPolicy, G_STAR_THRESHOLD, X_STAR_THRESHOLD } from '../lib/loyaltyPolicy';
import { signTicketQr } from '../lib/qrSigner';

export interface SePayBooking {
  id: string; booking_code: string; user_id: string | null; showtime_id: string;
  voucher_code: string | null; stars_used: number; total_amount: number;
  status: string; expires_at: string | null;
}

const WON = `EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'PAID' AND paid_transaction_id = ?)`;
// A retry with the same winning ID also matches WON. It must not consume the voucher twice.
const APPLY_ONCE = `${WON} AND EXISTS (SELECT 1 FROM payment_transactions WHERE id = ? AND status = 'RECEIVED')`;
const YEAR_END = `strftime('%Y', paid_at, '+7 hours') || '-12-31 17:00:00'`;

function earnStars(db: D1Database, bookingId: string, transactionId: string) {
  // Use the actual payment year, excluding this ticket from the spend used to select its rate.
  return db.prepare(
    `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
     SELECT ?, user_id, id, earned, 'EARN', 'earn:' || booking_code, ${YEAR_END}
     FROM (
       SELECT id, user_id, booking_code, paid_at,
         CAST(ROUND(total_amount * CASE WHEN spend >= ? THEN ? WHEN spend >= ? THEN ? ELSE ? END / 1000) AS INTEGER) AS earned
       FROM (
         SELECT b.id, b.user_id, b.booking_code, b.paid_at, b.total_amount,
           (SELECT COALESCE(SUM(other.total_amount), 0) FROM bookings other
            WHERE other.user_id = b.user_id AND other.status = 'PAID' AND other.id <> b.id
              AND strftime('%Y', COALESCE(other.paid_at, other.created_at), '+7 hours')
                  = strftime('%Y', b.paid_at, '+7 hours')) AS spend
         FROM bookings b WHERE b.id = ? AND b.user_id IS NOT NULL
       )
     ) WHERE earned > 0 AND ${APPLY_ONCE}`,
  ).bind(
    crypto.randomUUID(), X_STAR_THRESHOLD, getTierPolicy(X_STAR_THRESHOLD).earnRate,
    G_STAR_THRESHOLD, getTierPolicy(G_STAR_THRESHOLD).earnRate, getTierPolicy(0).earnRate,
    bookingId, bookingId, transactionId, transactionId,
  );
}

export async function processMatchedSePayPayment(
  db: D1Database,
  booking: SePayBooking,
  transactionId: string,
  transferAmount: number,
  qrSecret: string,
): Promise<void> {
  const seats = await queryAll<{ seat_code: string }>(db,
    'SELECT seat_code FROM booking_seats WHERE booking_id = ?', booking.id,
  );
  const qrToken = await signTicketQr({
    bookingCode: booking.booking_code, showtimeId: booking.showtime_id,
    seats: seats.map((s) => s.seat_code), issuedAt: Date.now(),
  }, qrSecret);
  const txStatus = transferAmount > booking.total_amount ? 'OVERPAID_MATCHED' : 'MATCHED';
  const winner = [booking.id, transactionId];
  const once = [...winner, transactionId];
  await db.batch([
    db.prepare(
      `UPDATE bookings SET status = 'PAID', qr_token = ?, paid_at = datetime('now'), paid_transaction_id = ?
       WHERE id = ? AND status = 'PENDING' AND expires_at > datetime('now')
         AND EXISTS (SELECT 1 FROM payment_transactions WHERE id = ? AND status = 'RECEIVED'
                     AND amount = ? AND amount >= bookings.total_amount)
         AND EXISTS (SELECT 1 FROM booking_seats WHERE booking_id = bookings.id)
         AND (voucher_code IS NULL OR EXISTS (
           SELECT 1 FROM vouchers v WHERE v.code = bookings.voucher_code AND v.is_active = 1
             AND (v.owner_user_id IS NULL OR v.owner_user_id = bookings.user_id)
             AND (v.max_usage IS NULL OR v.max_usage = 0 OR v.used_count < v.max_usage)))
         AND (stars_used = 0 OR stars_used <= (
           SELECT COALESCE(SUM(delta), 0) FROM stars_ledger WHERE user_id = bookings.user_id
             AND (expires_at IS NULL OR expires_at > datetime('now'))))`,
    ).bind(qrToken, transactionId, booking.id, transactionId, transferAmount),
    db.prepare(
      `UPDATE vouchers SET used_count = used_count + 1
       WHERE code = (SELECT voucher_code FROM bookings WHERE id = ?)
         AND (max_usage IS NULL OR max_usage = 0 OR used_count < max_usage) AND ${APPLY_ONCE}`,
    ).bind(booking.id, ...once),
    db.prepare(
      `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
       SELECT ?, user_id, id, -stars_used, 'REDEEM', 'redeem:' || booking_code, ${YEAR_END}
       FROM bookings WHERE id = ? AND stars_used > 0 AND user_id IS NOT NULL AND ${APPLY_ONCE}`,
    ).bind(crypto.randomUUID(), booking.id, ...once),
    earnStars(db, booking.id, transactionId),
    db.prepare(
      `UPDATE payment_transactions SET booking_id = ?, expected_amount = ?, updated_at = datetime('now'),
         status = CASE WHEN ${WON} THEN ? ELSE 'LATE_PAYMENT_NEEDS_REFUND' END,
         discrepancy_amount = CASE WHEN ${WON} THEN amount - ? ELSE amount END
       WHERE id = ? AND status = 'RECEIVED'`,
    ).bind(booking.id, booking.total_amount, ...winner, txStatus, ...winner, booking.total_amount, transactionId),
  ]);
}
