import type { Hono } from 'hono';
import { timingSafeEqual } from '../lib/crypto';
import { queryFirst, type AppEnv } from '../lib/db';
import { ApiError } from '../lib/response';
import { closeUnmatchedPayment, insertReceivedTransaction, recordShortPayment } from '../repositories/paymentRepository';
import { recordWebhookLog, type WebhookOutcome } from '../repositories/webhookLogRepository';
import { processMatchedSePayPayment, type SePayBooking } from '../services/sepayPaymentService';
import { readSePayPayload } from '../services/sepayPayload';

const noStore = { 'Cache-Control': 'no-store' };

async function safeLogWebhook(db: D1Database, entry: Parameters<typeof recordWebhookLog>[1]): Promise<void> {
  try { await recordWebhookLog(db, entry); } catch { /* logging must not block payment settlement */ }
}

function mapTxStatusToOutcome(status?: string | null): WebhookOutcome {
  if (status === 'MATCHED') return 'MATCHED';
  if (status === 'OVERPAID_MATCHED') return 'OVERPAID_MATCHED';
  if (status === 'LATE_PAYMENT_NEEDS_REFUND') return 'LATE_PAYMENT_NEEDS_REFUND';
  if (status === 'UNDERPAID') return 'UNDERPAID_NEEDS_REFUND';
  return 'ERROR';
}

export function registerWebhookRoutes(app: Hono<AppEnv>) {
  app.post('/webhooks/sepay', async (context) => {
    const { DB: db, SEPAY_WEBHOOK_SECRET: secret, JWT_SECRET: qrSecret, SEPAY_ACCOUNT_NO: account } = context.env;
    const requestId = context.get('requestId') ?? null;
    if (!secret?.trim() || !qrSecret?.trim()) {
      await safeLogWebhook(db, { outcome: 'ERROR', httpStatus: 503, errorCode: 'SERVER_MISCONFIGURED', requestId });
      throw new ApiError(503, 'SERVER_MISCONFIGURED', 'Thiếu cấu hình cho SePay hoặc QR.');
    }
    if (!timingSafeEqual(context.req.header('Authorization') || '', `Apikey ${secret}`)) {
      await safeLogWebhook(db, { outcome: 'REJECTED', httpStatus: 401, errorCode: 'UNAUTHORIZED', requestId });
      throw new ApiError(401, 'UNAUTHORIZED', 'Thông tin xác thực SePay không hợp lệ.');
    }
    let payload: Awaited<ReturnType<typeof readSePayPayload>>;
    try {
      payload = await readSePayPayload(context.req.raw, account);
    } catch (error) {
      const code = error instanceof ApiError ? error.code : 'INVALID_PAYLOAD';
      const status = error instanceof ApiError ? error.status : 400;
      await safeLogWebhook(db, { outcome: 'REJECTED', httpStatus: status, errorCode: code, requestId });
      throw error;
    }
    const { transferAmount: amount, content } = payload;
    const eventId = String(payload.id);
    const code = content.match(/GLX[A-Z0-9]{6}/i)?.[0]?.toUpperCase() ?? null;
    let transactionId: string | null = null;
    try {
      transactionId = await insertReceivedTransaction(db, {
        transactionId: eventId, amount, content, rawPayload: JSON.stringify(payload),
      });
      if (!transactionId) {
        await safeLogWebhook(db, { eventId, bookingCode: code, outcome: 'DUPLICATE', httpStatus: 200, requestId });
        return context.json({ success: true, duplicate: true }, 200, noStore);
      }
      if (payload.transferType !== 'in') {
        await closeUnmatchedPayment(db, transactionId, 'IGNORED');
        await safeLogWebhook(db, { eventId, transactionId, bookingCode: code, outcome: 'UNMATCHED', httpStatus: 200, errorCode: 'IGNORED_OUTBOUND', requestId });
        return context.json({ success: true, ignored: true }, 200, noStore);
      }
      const booking = code ? await queryFirst<SePayBooking>(db,
        `SELECT id, booking_code, user_id, showtime_id, voucher_code, stars_used, total_amount, status, expires_at
         FROM bookings WHERE booking_code = ? LIMIT 1`, code,
      ) : null;
      if (!booking) {
        await closeUnmatchedPayment(db, transactionId, 'UNMATCHED');
        await safeLogWebhook(db, { eventId, transactionId, bookingCode: code, outcome: 'UNMATCHED', httpStatus: 200, requestId });
        return context.json({ success: true }, 200, noStore);
      }
      if (amount < booking.total_amount) {
        await recordShortPayment(db, transactionId, booking.id);
      } else {
        await processMatchedSePayPayment(db, booking, transactionId, amount, qrSecret);
      }
      const tx = await queryFirst<{ status: string; attempt_count: number }>(
        db, 'SELECT status, attempt_count FROM payment_transactions WHERE id = ? LIMIT 1', transactionId,
      );
      await safeLogWebhook(db, {
        eventId, transactionId, bookingCode: code, outcome: mapTxStatusToOutcome(tx?.status),
        attempt: tx?.attempt_count ?? 1, httpStatus: 200, requestId,
      });
      return context.json({ success: true }, 200, noStore);
    } catch (error) {
      const errCode = error instanceof ApiError ? error.code : 'INTERNAL_ERROR';
      const status = error instanceof ApiError ? error.status : 500;
      await safeLogWebhook(db, { eventId, transactionId, bookingCode: code, outcome: 'ERROR', httpStatus: status, errorCode: errCode, requestId });
      throw error;
    }
  });
}
