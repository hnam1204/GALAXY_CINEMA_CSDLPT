import type { Hono } from 'hono';
import { timingSafeEqual } from '../lib/crypto';
import { queryFirst, type AppEnv } from '../lib/db';
import { ApiError } from '../lib/response';
import { closeUnmatchedPayment, insertReceivedTransaction, recordShortPayment } from '../repositories/paymentRepository';
import { processMatchedSePayPayment, type SePayBooking } from '../services/sepayPaymentService';
import { readSePayPayload } from '../services/sepayPayload';

const noStore = { 'Cache-Control': 'no-store' };

export function registerWebhookRoutes(app: Hono<AppEnv>) {
  app.post('/webhooks/sepay', async (context) => {
    const { DB: db, SEPAY_WEBHOOK_SECRET: secret, JWT_SECRET: qrSecret, SEPAY_ACCOUNT_NO: account } = context.env;
    if (!secret?.trim() || !qrSecret?.trim()) {
      throw new ApiError(503, 'SERVER_MISCONFIGURED', 'Thiếu cấu hình cho SePay hoặc QR.');
    }
    if (!timingSafeEqual(context.req.header('Authorization') || '', `Apikey ${secret}`)) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Thông tin xác thực SePay không hợp lệ.');
    }
    const payload = await readSePayPayload(context.req.raw, account);
    const { transferAmount: amount, content } = payload;
    const transactionId = await insertReceivedTransaction(db, {
      transactionId: String(payload.id), amount, content, rawPayload: JSON.stringify(payload),
    });
    if (!transactionId) return context.json({ success: true, duplicate: true }, 200, noStore);
    if (payload.transferType !== 'in') {
      await closeUnmatchedPayment(db, transactionId, 'IGNORED');
      return context.json({ success: true, ignored: true }, 200, noStore);
    }

    const code = content.match(/GLX[A-Z0-9]{6}/i)?.[0]?.toUpperCase();
    const booking = code ? await queryFirst<SePayBooking>(db,
      `SELECT id, booking_code, user_id, showtime_id, voucher_code, stars_used, total_amount, status, expires_at
       FROM bookings WHERE booking_code = ? LIMIT 1`, code,
    ) : null;
    if (!booking) {
      await closeUnmatchedPayment(db, transactionId, 'UNMATCHED');
    } else if (amount < booking.total_amount) {
      await recordShortPayment(db, transactionId, booking.id);
    } else {
      await processMatchedSePayPayment(db, booking, transactionId, amount, qrSecret);
    }
    return context.json({ success: true }, 200, noStore);
  });
}
