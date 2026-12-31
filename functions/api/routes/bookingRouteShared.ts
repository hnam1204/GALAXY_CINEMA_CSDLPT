import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { ApiError } from '../lib/response';

export const comboInputSchema = z.object({
  comboId: z.string().min(1).max(128),
  quantity: z.number().int().min(1).max(10),
});

export const quoteSchema = z.object({
  showtimeId: z.string().min(1).max(128),
  seats: z.array(z.string().regex(/^[A-Z]\d{1,2}$/)).min(1).max(8),
  combos: z.array(comboInputSchema).max(20).default([]),
  voucherCode: z.string().trim().max(64).optional(),
  useStars: z.number().int().min(0).max(500).optional(),
});

export const createBookingSchema = quoteSchema.extend({
  holdToken: z.string().trim().min(8).max(128),
  paymentMethod: z.string().default('sepay'),
});

export type QuoteInput = z.infer<typeof quoteSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'GLX' + Array.from(bytes, (byte) => chars[byte % chars.length]).join('');
}

export async function parseJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
  }
  return parsed.data;
}

export function assertBookingReadAccess(userId: string | null, user: { id: string; role: string }): void {
  if (userId !== user.id && user.role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập đơn đặt vé này');
  }
}

export function assertBookingCancelAccess(userId: string | null, user: { id: string; role: string }): void {
  if (userId !== user.id && user.role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền hủy đơn này');
  }
}

export function paymentDetails(
  env: AppEnv['Bindings'],
  bookingCode: string,
  totalAmount: number,
) {
  const bankCode = env.SEPAY_BANK_CODE?.trim();
  const accountNo = env.SEPAY_ACCOUNT_NO?.trim();
  const accountName = env.SEPAY_ACCOUNT_NAME?.trim();
  if (!bankCode || !accountNo || !accountName) {
    throw new ApiError(503, 'SERVER_MISCONFIGURED', 'Thanh toán chuyển khoản hiện chưa sẵn sàng');
  }
  const qrImageUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(accountNo)}&bank=${encodeURIComponent(bankCode)}&amount=${totalAmount}&des=${encodeURIComponent(bookingCode)}`;
  return { bankCode, accountNo, accountName, transferContent: bookingCode, qrImageUrl };
}
