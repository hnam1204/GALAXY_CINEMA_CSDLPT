import { queryFirst } from '../lib/db';

export interface PaymentTransactionInput {
  transactionId: string;
  amount: number;
  content: string;
  rawPayload: string;
}

export async function insertReceivedTransaction(
  db: D1Database,
  input: PaymentTransactionInput,
): Promise<boolean> {
  const result = await db
    .prepare(
      `INSERT OR IGNORE INTO payment_transactions
       (id, booking_id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status)
       VALUES (?, NULL, 'SEPAY', ?, ?, ?, ?, 'RECEIVED')`,
    )
    .bind(crypto.randomUUID(), input.transactionId, input.amount, input.content, input.rawPayload)
    .run();
  return Number(result.meta.changes ?? 0) === 1;
}

export async function updatePaymentTransaction(
  db: D1Database,
  transactionId: string,
  values: { bookingId?: string; status: string; expectedAmount?: number | null; discrepancyAmount?: number },
): Promise<void> {
  await db
    .prepare(
      `UPDATE payment_transactions
       SET booking_id = COALESCE(?, booking_id), status = ?, expected_amount = ?, discrepancy_amount = ?
       WHERE sepay_tx_id = ?`,
    )
    .bind(
      values.bookingId ?? null,
      values.status,
      values.expectedAmount ?? null,
      values.discrepancyAmount ?? 0,
      transactionId,
    )
    .run();
}

export async function findPaymentTransaction(
  db: D1Database,
  transactionId: string,
): Promise<{ status: string } | null> {
  return queryFirst<{ status: string }>(
    db,
    'SELECT status FROM payment_transactions WHERE sepay_tx_id = ? LIMIT 1',
    transactionId,
  );
}
