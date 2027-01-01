import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { buildConditionalAuditLogStatement } from './auditLogRepository';
import { SEAT_SNAPSHOT_SQL } from './bookingLifecycleRepository';
import type { PaymentAlert } from './adminTypes';

export interface PaymentAuditMeta {
  actorUserId: string; actorRole: 'ADMIN' | 'STAFF'; ip: string | null; requestId: string | null;
}

const ALERT_STATUSES = "'LATE_PAYMENT_NEEDS_REFUND', 'UNDERPAID', 'OVERPAID_MATCHED', 'UNMATCHED'";
const CAN_REFUND = `p.status = 'OVERPAID_MATCHED' AND b.status = 'PAID' AND b.checked_in_at IS NULL
  AND (b.paid_transaction_id = p.id OR (b.paid_transaction_id IS NULL AND NOT EXISTS (
    SELECT 1 FROM payment_transactions other WHERE other.booking_id = b.id
      AND other.status IN ('MATCHED', 'OVERPAID_MATCHED') AND other.id <> p.id)))`;

export async function listPaymentAlerts(db: D1Database, isAdmin = false): Promise<PaymentAlert[]> {
  const details = isAdmin ? `, p.amount, p.expected_amount AS expectedAmount,
    p.discrepancy_amount AS discrepancyAmount, p.transfer_content AS transferContent,
    p.attempt_count AS attemptCount, (${CAN_REFUND}) AS canRefundTicket` : '';
  const rows = await queryAll<PaymentAlert>(db,
    `SELECT p.id, p.booking_id AS bookingId, b.booking_code AS bookingCode, p.status, p.created_at AS createdAt ${details}
     FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id
     WHERE p.resolved_at IS NULL AND (p.status IN (${ALERT_STATUSES})
       OR (p.status = 'RECEIVED' AND p.created_at < datetime('now', '-2 minutes')))
     ORDER BY p.created_at DESC, p.id DESC`,
  );
  return isAdmin ? rows.map((row) => ({ ...row, canRefundTicket: Boolean(row.canRefundTicket) })) : rows;
}

async function resolutionConflict(db: D1Database, transactionId: string): Promise<never> {
  const row = await queryFirst<{ resolved_at: string | null }>(db,
    `SELECT resolved_at FROM payment_transactions WHERE id = ? AND status IN (${ALERT_STATUSES})`, transactionId,
  );
  if (!row) throw new ApiError(404, 'PAYMENT_ALERT_NOT_FOUND', 'Không tìm thấy cảnh báo cần đối soát.');
  if (row.resolved_at !== null) throw new ApiError(409, 'PAYMENT_ALERT_ALREADY_RESOLVED', 'Giao dịch này đã được xử lý.');
  throw new ApiError(409, 'PAYMENT_ALERT_NOT_REFUNDABLE', 'Giao dịch không đủ điều kiện hoàn toàn bộ vé.');
}

export async function resolvePaymentAlert(
  db: D1Database, transactionId: string, userId: string, note: string, markRefunded: boolean, audit?: PaymentAuditMeta,
): Promise<{ id: string; resolved: true; refunded: boolean }> {
  const before = await queryFirst<{ id: string; status: string; booking_id: string | null; resolved_at: string | null }>(
    db, 'SELECT id, status, booking_id, resolved_at FROM payment_transactions WHERE id = ? LIMIT 1', transactionId,
  );
  const auditMeta = audit ?? { actorUserId: userId, actorRole: 'ADMIN' as const, ip: null, requestId: null };
  const claim = crypto.randomUUID();
  if (!markRefunded) {
    const [result] = await db.batch([
      db.prepare(
        `UPDATE payment_transactions SET resolved_at = datetime('now'), resolved_by = ?,
           resolution_note = ?, updated_at = datetime('now')
         WHERE id = ? AND resolved_at IS NULL AND status IN (${ALERT_STATUSES})`,
      ).bind(userId, claim, transactionId),
      buildConditionalAuditLogStatement(
        db,
        { ...auditMeta, action: 'PAYMENT_ALERT_RESOLVED', targetType: 'payment_alert', targetId: transactionId, before, after: { id: transactionId, resolved: true, refunded: false, note } },
        'EXISTS (SELECT 1 FROM payment_transactions WHERE id = ? AND resolution_note = ?)',
        [transactionId, claim],
      ),
      db.prepare('UPDATE payment_transactions SET resolution_note = ? WHERE id = ? AND resolution_note = ?').bind(note, transactionId, claim),
    ]);
    if (result.meta.changes !== 1) return resolutionConflict(db, transactionId);
    return { id: transactionId, resolved: true, refunded: false };
  }

  const claimedBooking = 'SELECT booking_id FROM payment_transactions WHERE id = ? AND resolution_note = ?';
  const [lock, refunded] = await db.batch([
    db.prepare(
      `UPDATE payment_transactions AS p SET resolved_at = datetime('now'), resolved_by = ?,
         resolution_note = ?, updated_at = datetime('now')
       WHERE id = ? AND resolved_at IS NULL
         AND EXISTS (SELECT 1 FROM bookings b WHERE b.id = p.booking_id AND ${CAN_REFUND})`,
    ).bind(userId, claim, transactionId),
    db.prepare(
      `UPDATE bookings SET status = 'REFUNDED', seat_snapshot = ${SEAT_SNAPSHOT_SQL}, qr_token = NULL
       WHERE id = (${claimedBooking}) AND status = 'PAID' AND checked_in_at IS NULL`,
    ).bind(transactionId, claim),
    db.prepare(`DELETE FROM booking_seats WHERE booking_id = (${claimedBooking})`).bind(transactionId, claim),
    db.prepare(
      `INSERT INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
       SELECT ?, user_id, booking_id, -SUM(delta), 'REFUND', 'refund:' || booking_id, MAX(expires_at)
       FROM stars_ledger WHERE booking_id = (${claimedBooking}) AND type = 'EARN'
       GROUP BY booking_id, user_id HAVING SUM(delta) > 0`,
    ).bind(crypto.randomUUID(), transactionId, claim),
    buildConditionalAuditLogStatement(
      db,
      { ...auditMeta, action: 'BOOKING_REFUNDED', targetType: 'booking', targetId: before?.booking_id || transactionId, before, after: { transactionId, bookingId: before?.booking_id ?? null, refunded: true, note } },
      'EXISTS (SELECT 1 FROM payment_transactions WHERE id = ? AND resolution_note = ?)',
      [transactionId, claim],
    ),
    db.prepare('UPDATE payment_transactions SET resolution_note = ? WHERE id = ? AND resolution_note = ?').bind(note, transactionId, claim),
  ]);
  if (lock.meta.changes !== 1) return resolutionConflict(db, transactionId);
  return { id: transactionId, resolved: true, refunded: refunded.meta.changes === 1 };
}
