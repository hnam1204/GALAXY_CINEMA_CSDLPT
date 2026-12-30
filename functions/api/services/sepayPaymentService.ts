import { queryAll } from '../lib/db';
import { calculateEarnedStars, getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';
import { signTicketQr } from '../lib/qrSigner';
import { updatePaymentTransaction } from '../repositories/paymentRepository';
import { getUserAnnualSpend } from '../repositories/userStarsRepository';

export interface SePayBooking {
  id: string; booking_code: string; user_id: string | null; showtime_id: string;
  voucher_code: string | null; stars_used: number; total_amount: number;
  status: string; expires_at: string | null;
}

export async function processMatchedSePayPayment(
  db: D1Database,
  booking: SePayBooking,
  transactionId: string,
  transferAmount: number,
  qrSecret: string,
): Promise<void> {
  const [seats, annualSpend] = await Promise.all([
    queryAll<{ seat_code: string }>(db, 'SELECT seat_code FROM booking_seats WHERE booking_id = ?', booking.id),
    booking.user_id ? getUserAnnualSpend(db, booking.user_id) : Promise.resolve(0),
  ]);
  const qrToken = await signTicketQr(
    { bookingCode: booking.booking_code, showtimeId: booking.showtime_id, seats: seats.map((s) => s.seat_code), issuedAt: Date.now() },
    qrSecret,
  );
  const txStatus = transferAmount > booking.total_amount ? 'OVERPAID_MATCHED' : 'MATCHED';
  const discrepancy = transferAmount - booking.total_amount;
  const expiresAt = getCurrentVnYearEndUtc();
  const earnedStars = booking.user_id ? calculateEarnedStars(booking.total_amount, annualSpend) : 0;

  const statements: D1PreparedStatement[] = [
    db.prepare(`UPDATE bookings SET status = 'PAID', qr_token = ? WHERE id = ? AND status = 'PENDING' AND expires_at > datetime('now')
      AND (voucher_code IS NULL OR EXISTS (SELECT 1 FROM vouchers v WHERE v.code = bookings.voucher_code AND (v.max_usage = 0 OR v.used_count < v.max_usage)))`).bind(qrToken, booking.id),
    db.prepare(`UPDATE payment_transactions SET booking_id = ?, status = ?, expected_amount = ?, discrepancy_amount = ?
      WHERE sepay_tx_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'PAID' AND qr_token = ?)`).bind(booking.id, txStatus, booking.total_amount, discrepancy, transactionId, booking.id, qrToken),
  ];
  if (booking.voucher_code) {
    statements.push(db.prepare(`UPDATE vouchers SET used_count = used_count + 1 WHERE code = ? AND (max_usage = 0 OR used_count < max_usage)`).bind(booking.voucher_code));
  }
  if (booking.user_id && booking.stars_used > 0) {
    statements.push(
      db.prepare(`INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at) VALUES (?, ?, ?, ?, 'REDEEM', ?, ?)`)
        .bind(crypto.randomUUID(), booking.user_id, booking.id, -booking.stars_used, `redeem:${booking.booking_code}`, expiresAt),
    );
  }
  if (booking.user_id && earnedStars > 0) {
    statements.push(
      db.prepare(`INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at) VALUES (?, ?, ?, ?, 'EARN', ?, ?)`)
        .bind(crypto.randomUUID(), booking.user_id, booking.id, earnedStars, `earn:${booking.booking_code}`, expiresAt),
    );
  }
  const results = await db.batch(statements);
  if (Number(results[0]?.meta.changes ?? 0) !== 1) {
    await updatePaymentTransaction(db, transactionId, {
      bookingId: booking.id,
      status: 'LATE_PAYMENT_NEEDS_REFUND',
      expectedAmount: booking.total_amount,
      discrepancyAmount: transferAmount,
    });
  }
}
