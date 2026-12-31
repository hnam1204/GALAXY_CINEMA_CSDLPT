import { queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';

export interface PaymentTransactionInput {
  transactionId: string;
  amount: number;
  content: string;
  rawPayload: string;
}

/** Keep the first transfer immutable. Only an unfinished receipt may be retried. */
export async function insertReceivedTransaction(
  db: D1Database,
  input: PaymentTransactionInput,
): Promise<string | null> {
  const row = await queryFirst<{ id: string }>(db,
    `INSERT INTO payment_transactions
       (id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status, updated_at)
     VALUES (?, 'SEPAY', ?, ?, ?, ?, 'RECEIVED', datetime('now'))
     ON CONFLICT(sepay_tx_id) DO UPDATE SET
       attempt_count = attempt_count + 1, updated_at = datetime('now')
     WHERE status = 'RECEIVED' AND amount = excluded.amount AND transfer_content = excluded.transfer_content
       AND COALESCE(json_extract(raw_payload, '$.transferType'), json_extract(excluded.raw_payload, '$.transferType'), '')
         = COALESCE(json_extract(excluded.raw_payload, '$.transferType'), '')
     RETURNING id`,
    crypto.randomUUID(), input.transactionId, input.amount, input.content, input.rawPayload,
  );
  if (row) return row.id;
  const existing = await queryFirst<{ status: string }>(db,
    'SELECT status FROM payment_transactions WHERE sepay_tx_id = ?', input.transactionId,
  );
  if (!existing || existing.status === 'RECEIVED') {
    throw new ApiError(409, 'VALIDATION_ERROR', 'Thông tin giao dịch không khớp với lần nhận trước.');
  }
  return null;
}

export async function closeUnmatchedPayment(db: D1Database, transactionId: string, status: 'IGNORED' | 'UNMATCHED') {
  await db.prepare(
    "UPDATE payment_transactions SET status = ?, updated_at = datetime('now') WHERE id = ? AND status = 'RECEIVED'",
  ).bind(status, transactionId).run();
}

export async function recordShortPayment(db: D1Database, transactionId: string, bookingId: string) {
  const active = "b.status = 'PENDING' AND b.expires_at > datetime('now')";
  await db.prepare(
    `UPDATE payment_transactions SET booking_id = b.id, expected_amount = b.total_amount,
       status = CASE WHEN ${active} THEN 'UNDERPAID' ELSE 'LATE_PAYMENT_NEEDS_REFUND' END,
       discrepancy_amount = CASE WHEN ${active} THEN amount - b.total_amount ELSE amount END,
       updated_at = datetime('now')
     FROM bookings b WHERE b.id = ? AND payment_transactions.id = ? AND payment_transactions.status = 'RECEIVED'`,
  ).bind(bookingId, transactionId).run();
}
