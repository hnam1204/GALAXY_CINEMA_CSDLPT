import { queryAll } from '../lib/db';
import { getCurrentVnYearEndUtc } from '../lib/loyaltyPolicy';
import { ApiError } from '../lib/response';
import { addStarsLedgerEntry } from './starsLedgerRepository';
import { getAvailableStarsBalance } from './userStarsRepository';

const VOUCHER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface RedeemedVoucherItem {
  code: string;
  discountValue: number;
  minOrder: number;
  expiresAt: string | null;
  isUsed: boolean;
  isExpired: boolean;
}

export interface RedeemStarsResult {
  voucherCode: string;
  discountValue: number;
  starsSpent: number;
  remainingStars: number;
  expiresAt: string;
}

function generateStarVoucherCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += VOUCHER_CHARS[bytes[i] % VOUCHER_CHARS.length];
  }
  return `STAR-${suffix}`;
}

export async function getUserRedeemedVouchers(
  db: D1Database,
  userId: string,
): Promise<RedeemedVoucherItem[]> {
  const rows = await queryAll<{
    code: string;
    value: number;
    min_order: number;
    max_usage: number;
    used_count: number;
    valid_to: string | null;
  }>(
    db,
    `SELECT code, value, min_order, max_usage, used_count, valid_to
     FROM vouchers WHERE owner_user_id = ? ORDER BY rowid DESC`,
    userId,
  );
  const nowMs = Date.now();
  return rows.map((row) => ({
    code: row.code,
    discountValue: row.value,
    minOrder: row.min_order,
    expiresAt: row.valid_to,
    isUsed: row.max_usage > 0 && row.used_count >= row.max_usage,
    isExpired: Boolean(row.valid_to && Date.parse(row.valid_to) < nowMs),
  }));
}

export async function redeemStarsForVoucher(
  db: D1Database,
  userId: string,
  stars: number,
): Promise<RedeemStarsResult> {
  const voucherCode = generateStarVoucherCode();
  const discountValue = stars * 1000;
  const minOrder = discountValue + 10_000;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const ledgerId = crypto.randomUUID();

  const deductResult = await db
    .prepare(
      `INSERT INTO stars_ledger (id, user_id, booking_id, type, delta, idempotency_key, expires_at)
       SELECT ?, ?, NULL, 'REDEEM', -?, ?, ?
       WHERE ((SELECT COALESCE(SUM(delta), 0) FROM stars_ledger
               WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now')))
              - (SELECT COALESCE(SUM(stars_used), 0) FROM bookings
                 WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now'))) >= ?`,
    )
    .bind(ledgerId, userId, stars, `voucher:${voucherCode}`, getCurrentVnYearEndUtc(), userId, userId, stars)
    .run();

  if (!deductResult.meta.changes) {
    throw new ApiError(400, 'INSUFFICIENT_STARS', 'Số dư Stars khả dụng không đủ để đổi gói này');
  }

  try {
    await db
      .prepare(
        `INSERT INTO vouchers (code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active, owner_user_id)
         VALUES (?, 'FIXED', ?, ?, 1, 0, datetime('now'), ?, 1, ?)`,
      )
      .bind(voucherCode, discountValue, minOrder, expiresAt, userId)
      .run();
  } catch (error) {
    await addStarsLedgerEntry(db, {
      id: crypto.randomUUID(),
      userId,
      delta: stars,
      type: 'REFUND',
      idempotencyKey: `voucher-rollback:${voucherCode}`,
    });
    throw error;
  }

  const remainingStars = await getAvailableStarsBalance(db, userId);
  return { voucherCode, discountValue, starsSpent: stars, remainingStars, expiresAt };
}
