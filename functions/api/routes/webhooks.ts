import type { Hono } from 'hono';
import { z } from 'zod';
import { queryFirst, type AppEnv } from '../lib/db';
import { ApiError } from '../lib/response';
import { insertReceivedTransaction, updatePaymentTransaction } from '../repositories/paymentRepository';
import { processMatchedSePayPayment, type SePayBooking } from '../services/sepayPaymentService';

const payloadSchema = z.object({
  id: z.union([z.number(), z.string()]),
  content: z.string().max(500).default(''),
  transferType: z.string().max(20).default(''),
  transferAmount: z.number().finite().positive().max(500_000_000),
  referenceCode: z.string().max(120).optional(),
  gateway: z.string().max(60).optional(),
  accountNumber: z.string().max(40).optional(),
});

function sameSecret(actual: string, expected: string): boolean {
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let index = 0; index < actual.length; index += 1) diff |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  return diff === 0;
}

function findBookingCode(content: string): string | null {
  return content.match(/GLX[A-Z0-9]{6}/i)?.[0]?.toUpperCase() ?? null;
}

export function registerWebhookRoutes(app: Hono<AppEnv>) {
  app.post('/webhooks/sepay', async (context) => {
    const webhookSecret = context.env.SEPAY_WEBHOOK_SECRET;
    const qrSecret = context.env.JWT_SECRET;
    if (!webhookSecret || !qrSecret) throw new ApiError(500, 'SERVER_MISCONFIGURED', 'Thiếu secret cấu hình cho SePay hoặc QR');
    if (!sameSecret(context.req.header('Authorization') || '', `Apikey ${webhookSecret}`)) throw new ApiError(401, 'UNAUTHORIZED', 'Invalid SePay webhook API key');
    const contentLength = Number(context.req.header('Content-Length') || 0);
    if (contentLength > 32_768) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Payload quá lớn');
    const rawBody = await context.req.raw.text();
    if (rawBody.length > 32_768) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Payload quá lớn');
    let raw: unknown;
    try { raw = JSON.parse(rawBody) as unknown; } catch { throw new ApiError(400, 'INVALID_JSON', 'Invalid JSON payload'); }
    const parsed = payloadSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid SePay payload');
    const payload = parsed.data;
    const transactionId = String(payload.id);
    if (!(await insertReceivedTransaction(context.env.DB, { transactionId, amount: payload.transferAmount, content: payload.content, rawPayload: JSON.stringify(payload) }))) return context.json({ success: true, duplicate: true }, 200, { 'Cache-Control': 'no-store' });
    if (payload.transferType !== 'in') {
      await updatePaymentTransaction(context.env.DB, transactionId, { status: 'IGNORED' });
      return context.json({ success: true, ignored: true }, 200, { 'Cache-Control': 'no-store' });
    }
    const code = findBookingCode(payload.content);
    if (!code) {
      await updatePaymentTransaction(context.env.DB, transactionId, { status: 'UNMATCHED' });
      return context.json({ success: true }, 200, { 'Cache-Control': 'no-store' });
    }
    const booking = await queryFirst<SePayBooking>(context.env.DB, `SELECT id, booking_code, user_id, showtime_id, voucher_code, stars_used, total_amount, status, expires_at FROM bookings WHERE booking_code = ? LIMIT 1`, code);
    if (!booking) {
      await updatePaymentTransaction(context.env.DB, transactionId, { status: 'UNMATCHED' });
      return context.json({ success: true }, 200, { 'Cache-Control': 'no-store' });
    }
    const nowText = new Date().toISOString().replace('T', ' ').slice(0, 19);
    if (booking.status !== 'PENDING' || !booking.expires_at || booking.expires_at <= nowText) {
      await updatePaymentTransaction(context.env.DB, transactionId, { bookingId: booking.id, status: 'LATE_PAYMENT_NEEDS_REFUND', expectedAmount: booking.total_amount, discrepancyAmount: payload.transferAmount });
      return context.json({ success: true }, 200, { 'Cache-Control': 'no-store' });
    }
    if (payload.transferAmount < booking.total_amount) {
      await updatePaymentTransaction(context.env.DB, transactionId, { bookingId: booking.id, status: 'UNDERPAID', expectedAmount: booking.total_amount, discrepancyAmount: payload.transferAmount - booking.total_amount });
      return context.json({ success: true }, 200, { 'Cache-Control': 'no-store' });
    }
    await processMatchedSePayPayment(context.env.DB, booking, transactionId, payload.transferAmount, qrSecret);
    return context.json({ success: true }, 200, { 'Cache-Control': 'no-store' });
  });
}
