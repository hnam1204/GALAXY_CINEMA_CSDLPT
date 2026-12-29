import type { Hono } from 'hono';
import { z } from 'zod';
import { queryAll, queryFirst, type AppEnv } from '../lib/db';
import { signTicketQr } from '../lib/qrSigner';
import { ApiError } from '../lib/response';

const sepayPayloadSchema = z.object({
  id: z.union([z.number(), z.string()]),
  gateway: z.string().optional().default(''),
  transactionDate: z.string().optional().default(''),
  accountNumber: z.string().optional().default(''),
  content: z.string().default(''),
  transferType: z.string().default(''),
  transferAmount: z.number(),
  referenceCode: z.string().optional().default(''),
});

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function registerWebhookRoutes(app: Hono<AppEnv>) {
  app.post('/webhooks/sepay', async (context) => {
    const secret = context.env.SEPAY_WEBHOOK_SECRET || '';
    const authHeader = context.req.header('Authorization') || '';
    const expected = `Apikey ${secret}`;
    if (!secret || !constantTimeEqual(authHeader, expected)) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid SePay webhook API key');
    }

    let raw: unknown;
    try {
      raw = await context.req.json();
    } catch {
      throw new ApiError(400, 'INVALID_JSON', 'Invalid JSON payload');
    }
    const parsed = sepayPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid SePay payload');
    }
    const payload = parsed.data;
    if (payload.transferType !== 'in') {
      return context.json({ success: true, ignored: true });
    }

    const txId = String(payload.id);
    const dup = await queryFirst<{ id: string }>(
      context.env.DB,
      'SELECT id FROM payment_transactions WHERE sepay_tx_id = ? LIMIT 1',
      txId,
    );
    if (dup) {
      return context.json({ success: true, duplicate: true });
    }

    const match = payload.content.match(/GLX[A-Z0-9]{6}/i);
    const bookingCode = match ? match[0].toUpperCase() : null;
    if (!bookingCode) {
      return context.json({ success: true, ignored: true });
    }

    const booking = await queryFirst<{
      id: string;
      booking_code: string;
      user_id: string | null;
      showtime_id: string;
      voucher_code: string | null;
      stars_used: number;
      total_amount: number;
      status: string;
    }>(
      context.env.DB,
      `SELECT id, booking_code, user_id, showtime_id, voucher_code, stars_used, total_amount, status
       FROM bookings WHERE booking_code = ? LIMIT 1`,
      bookingCode,
    );
    if (!booking) {
      return context.json({ success: true, ignored: true });
    }

    if (booking.status !== 'PENDING' || payload.transferAmount < booking.total_amount) {
      await context.env.DB.prepare(
        `INSERT OR IGNORE INTO payment_transactions
         (id, booking_id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status)
         VALUES (?, ?, 'SEPAY', ?, ?, ?, ?, ?)`,
      )
        .bind(
          crypto.randomUUID(),
          booking.id,
          txId,
          payload.transferAmount,
          payload.content,
          JSON.stringify(payload),
          booking.status !== 'PENDING' ? 'LATE_OR_ALREADY_PAID' : 'UNDERPAID',
        )
        .run();
      return context.json({ success: true });
    }

    const seatRows = await queryAll<{ seat_code: string }>(
      context.env.DB,
      'SELECT seat_code FROM booking_seats WHERE booking_id = ?',
      booking.id,
    );
    const qrSecret = context.env.JWT_SECRET || secret;
    const qrToken = await signTicketQr(
      {
        bookingCode: booking.booking_code,
        showtimeId: booking.showtime_id,
        seats: seatRows.map((s) => s.seat_code),
        issuedAt: Date.now(),
      },
      qrSecret,
    );

    const statements: D1PreparedStatement[] = [
      context.env.DB.prepare(
        `INSERT INTO payment_transactions
         (id, booking_id, provider, sepay_tx_id, amount, transfer_content, raw_payload, status)
         VALUES (?, ?, 'SEPAY', ?, ?, ?, ?, 'MATCHED')`,
      ).bind(
        crypto.randomUUID(),
        booking.id,
        txId,
        payload.transferAmount,
        payload.content,
        JSON.stringify(payload),
      ),
      context.env.DB.prepare(
        "UPDATE bookings SET status = 'PAID', qr_token = ? WHERE id = ? AND status = 'PENDING'",
      ).bind(qrToken, booking.id),
    ];

    if (booking.voucher_code) {
      statements.push(
        context.env.DB.prepare('UPDATE vouchers SET used_count = used_count + 1 WHERE code = ?').bind(
          booking.voucher_code,
        ),
      );
    }

    if (booking.user_id) {
      if (booking.stars_used > 0) {
        statements.push(
          context.env.DB.prepare(
            `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key)
             VALUES (?, ?, ?, ?, 'REDEEM', ?)`,
          ).bind(
            crypto.randomUUID(),
            booking.user_id,
            booking.id,
            -booking.stars_used,
            `redeem:${booking.booking_code}`,
          ),
        );
      }
      statements.push(
        context.env.DB.prepare(
          `INSERT OR IGNORE INTO stars_ledger (id, user_id, booking_id, delta, type, idempotency_key)
           VALUES (?, ?, ?, 10, 'EARN', ?)`,
        ).bind(crypto.randomUUID(), booking.user_id, booking.id, `earn:${booking.booking_code}`),
      );
    }

    await context.env.DB.batch(statements);
    return context.json({ success: true });
  });
}
