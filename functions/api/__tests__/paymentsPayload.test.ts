import { expect, it } from 'vitest';
import { readSePayPayload } from '../services/sepayPayload';
import { fixture } from './fixture';

const payment = { id: 123, transferType: 'in', transferAmount: 100000, content: 'Nội dung' };

it('B4 rejects invalid credentials, amounts, identifiers and destinations before writing a receipt', async () => {
  const { request, sql } = await fixture();
  const path = '/webhooks/sepay';
  expect((await request(path, undefined, payment, { Authorization: '' })).status).toBe(401);
  for (const transferAmount of [-1, 0, 0.5, 500_000_001]) {
    expect((await request(path, undefined, { ...payment, transferAmount })).status).toBe(400);
  }
  expect((await request(path, undefined, { ...payment, id: '   ' })).status).toBe(400);
  expect((await request(path, undefined, { ...payment, accountNumber: 'wrong' })).status).toBe(400);
  expect(sql.prepare('SELECT COUNT(*) n FROM payment_transactions').get()?.n).toBe(0);
});

it('B4 enforces a cumulative byte limit, including multibyte UTF-8 in a streamed payload', async () => {
  const { request, sql } = await fixture();
  const payload = { ...payment, extension: '' };
  const room = 32768 - new TextEncoder().encode(JSON.stringify(payload)).byteLength;
  const exactly = { ...payload, extension: 'a'.repeat(room) };
  const oversized = { ...payload, extension: 'ế'.repeat(Math.ceil((room + 1) / 3)) };
  const path = '/webhooks/sepay';
  expect((await request(path, undefined, oversized)).status).toBe(413);
  expect((await request(path, undefined, payment, { 'Content-Length': '32769' })).status).toBe(413);
  expect(sql.prepare('SELECT COUNT(*) n FROM payment_transactions').get()?.n).toBe(0);
  expect((await request(path, undefined, exactly)).status).toBe(200);
});

it('B4 cancels an oversized chunked body before parsing JSON', async () => {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(32768));
      controller.enqueue(new Uint8Array(1));
    },
    cancel() { cancelled = true; },
  });
  const init = { method: 'POST', body, duplex: 'half' };
  await expect(readSePayPayload(new Request('http://localhost', init))).rejects.toMatchObject({ status: 413 });
  expect(cancelled).toBe(true);
});
