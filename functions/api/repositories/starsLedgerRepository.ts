import { getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';

export async function addStarsLedgerEntry(
  db: D1Database,
  payload: {
    id: string;
    userId: string;
    bookingId?: string | null;
    delta: number;
    type: 'EARN' | 'REDEEM' | 'REFUND';
    idempotencyKey: string;
    expiresAt?: string;
  },
): Promise<void> {
  await db
    .prepare(
      `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      payload.id,
      payload.userId,
      payload.bookingId ?? null,
      payload.delta,
      payload.type,
      payload.idempotencyKey,
      payload.expiresAt ?? getCurrentVnYearEndUtc(),
    )
    .run();
}
