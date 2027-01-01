import { z } from 'zod';
import { ApiError } from '../lib/response';

const MAX_BYTES = 32_768;
const payloadSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().trim().regex(/^[A-Za-z0-9._-]{1,64}$/)]),
  content: z.string().max(500).default(''),
  transferType: z.enum(['in', 'out']),
  transferAmount: z.number().int().positive().max(500_000_000),
  referenceCode: z.string().max(120).optional(),
  gateway: z.string().max(60).optional(),
  accountNumber: z.string().trim().min(1).max(40).optional(),
});

function tooLarge() {
  return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Nội dung giao dịch vượt quá giới hạn cho phép.');
}

async function readBytes(request: Request): Promise<Uint8Array> {
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'INVALID_JSON', 'Thiếu nội dung giao dịch.');
  const bytes = new Uint8Array(MAX_BYTES);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return bytes.subarray(0, size);
      if (value.byteLength > MAX_BYTES - size) {
        await reader.cancel().catch(() => undefined);
        throw tooLarge();
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function readSePayPayload(request: Request, expectedAccount?: string) {
  const bytes = await readBytes(request);
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Nội dung giao dịch không phải JSON hợp lệ.');
  }
  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu giao dịch không hợp lệ.');
  const { accountNumber, ...payload } = parsed.data;
  if (accountNumber && accountNumber !== expectedAccount?.trim()) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Tài khoản nhận giao dịch không hợp lệ.');
  }
  return payload;
}
