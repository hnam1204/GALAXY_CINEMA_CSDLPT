import { queryAll, queryFirst } from '../lib/db';
import { getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';
import { ApiError } from '../lib/response';
import type { PaymentAlert } from './adminTypes';

const ALERT_STATUSES = "'LATE_PAYMENT_NEEDS_REFUND', 'UNDERPAID', 'OVERPAID_MATCHED', 'UNMATCHED'";

export async function listPaymentAlerts(db: D1Database): Promise<PaymentAlert[]> {
  const rows = await queryAll<{
    id: string;
    booking_id: string | null;
    booking_code: string | null;
    amount: number;
    expected_amount: number | null;
    discrepancy_amount: number;
    status: string;
    transfer_content: string;
    created_at: string;
  }>(db, `SELECT p.id, p.booking_id, b.booking_code, p.amount, p.expected_amount,
    p.discrepancy_amount, p.status, p.transfer_content, p.created_at
    FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id
    WHERE p.status IN (${ALERT_STATUSES}) AND p.resolved_at IS NULL ORDER BY p.created_at DESC`);
  return rows.map((row) => ({
    id: row.id,
    bookingId: row.booking_id,
    bookingCode: row.booking_code,
    amount: row.amount,
    expectedAmount: row.expected_amount,
    discrepancyAmount: row.discrepancy_amount,
    status: row.status,
    transferContent: row.transfer_content,
    createdAt: row.created_at,
  }));
}

export async function resolvePaymentAlert(
  db: D1Database,
  transactionId: string,
  userId: string,
  note: string,
  markRefunded: boolean,
): Promise<{ id: string; resolved: true; refunded: boolean }> {
  const alert = await queryFirst<{
    id: string;
    booking_id: string | null;
    booking_status: string | null;
    booking_user_id: string | null;
  }>(
    db,
    `SELECT p.id, p.booking_id, b.status AS booking_status, b.user_id AS booking_user_id FROM payment_transactions p
     LEFT JOIN bookings b ON b.id = p.booking_id WHERE p.id = ? AND p.resolved_at IS NULL LIMIT 1`,
    transactionId,
  );
  if (!alert) throw new ApiError(404, 'PAYMENT_ALERT_NOT_FOUND', 'Không tìm thấy giao dịch cần đối soát');
  const shouldRefund = markRefunded && Boolean(alert.booking_id) && alert.booking_status === 'PAID';
  const earned = shouldRefund && alert.booking_id
    ? await queryFirst<{ earned_stars: number }>(
      db,
      `SELECT COALESCE(SUM(delta), 0) AS earned_stars
       FROM stars_ledger WHERE booking_id = ? AND type = 'EARN'`,
      alert.booking_id,
    )
    : null;
  const statements: D1PreparedStatement[] = [
    db.prepare(`UPDATE payment_transactions SET resolved_at = datetime('now'), resolved_by = ?, resolution_note = ? WHERE id = ?`)
      .bind(userId, note, transactionId),
  ];
  if (shouldRefund && alert.booking_id) {
    statements.push(
      db.prepare("UPDATE bookings SET status = 'REFUNDED' WHERE id = ? AND status = 'PAID'").bind(alert.booking_id),
      db.prepare('DELETE FROM booking_seats WHERE booking_id = ?').bind(alert.booking_id),
    );
    if (alert.booking_user_id && Number(earned?.earned_stars ?? 0) > 0) {
      statements.push(
        db.prepare(`INSERT OR IGNORE INTO stars_ledger
          (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
          VALUES (?, ?, ?, ?, 'REFUND', ?, ?)`)
          .bind(
            crypto.randomUUID(), alert.booking_user_id, alert.booking_id,
            -Number(earned?.earned_stars ?? 0), `refund:${alert.booking_id}`, getCurrentVnYearEndUtc(),
          ),
      );
    }
  }
  await db.batch(statements);
  return { id: transactionId, resolved: true, refunded: shouldRefund };
}
