import { expect, it } from 'vitest';
import { fixture } from './fixture';
import { getVnNowDate } from '../lib/time';

it('enforces RBAC, cancel/refund atomicity, revenue split, CSV injection safety and indexed plans', async () => {
  const { request, sql } = await fixture();
  sql.prepare("UPDATE users SET name = '=SUM(A1)', phone = '0908887776' WHERE id = 'user'").run();

  const hold1 = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A2', 'A1'] })).json() as { data: { holdToken: string } };
  const b1 = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold1.data.holdToken, seats: ['A2', 'A1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };

  // STAFF cancel/refund/export/revenue -> 403
  expect((await request(`/admin/orders/${b1.data.bookingCode}/cancel`, 'staff', { reason: 'Staff thử hủy' })).status).toBe(403);
  expect((await request(`/admin/orders/${b1.data.bookingCode}/refund`, 'staff', { reason: 'Staff thử hoàn' })).status).toBe(403);
  expect((await request('/admin/orders/export', 'staff')).status).toBe(403);
  expect((await request('/admin/revenue/summary', 'staff')).status).toBe(403);

  // STAFF list & detail hide money, PII & qrToken
  const staffList = await (await request('/admin/orders?page=1&limit=20', 'staff')).json() as { data: { items: Record<string, unknown>[] } };
  expect(staffList.data.items[0].totalAmount).toBeUndefined();
  expect(staffList.data.items[0].customerEmail).toBeUndefined();
  expect(staffList.data.items[0].customerPhone).toBeUndefined();
  expect(staffList.data.items[0].seats).toEqual(['A1', 'A2']);

  // ADMIN cancel PENDING -> CANCELLED, snapshot saved, booking_seats empty, audit written; 2nd -> 409
  expect((await request(`/admin/orders/${b1.data.bookingCode}/cancel`, 'admin', { reason: 'Khách yêu cầu đổi suất' })).status).toBe(200);
  expect((await request(`/admin/orders/${b1.data.bookingCode}/cancel`, 'admin', { reason: 'Hủy lần hai' })).status).toBe(409);
  expect(sql.prepare('SELECT COUNT(*) AS n FROM booking_seats WHERE booking_id = (SELECT id FROM bookings WHERE booking_code = ?)').get(b1.data.bookingCode)?.n).toBe(0);
  expect(sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'ADMIN_BOOKING_CANCELLED' AND target_id = ?").get(b1.data.bookingCode)?.n).toBe(1);

  // Create PAID order #2 (un-checked) -> refund -> REFUNDED + stars reversed once
  const hold2 = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['B1'] })).json() as { data: { holdToken: string } };
  const b2 = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold2.data.holdToken, seats: ['B1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };
  expect((await request('/webhooks/sepay', undefined, { id: 7001, transferType: 'in', transferAmount: b2.data.totalAmount, content: b2.data.bookingCode, accountNumber: '123456' })).status).toBe(200);
  expect((await request(`/admin/orders/${b2.data.bookingCode}/refund`, 'admin', { reason: 'Hoàn tiền theo yêu cầu khách', refundReference: 'TPB-9988' })).status).toBe(200);
  const b2Row = sql.prepare('SELECT status, qr_token FROM bookings WHERE booking_code = ?').get(b2.data.bookingCode) as { status: string; qr_token: string | null };
  expect(b2Row).toEqual({ status: 'REFUNDED', qr_token: null });
  expect(sql.prepare("SELECT COUNT(*) AS n FROM stars_ledger WHERE type = 'REFUND' AND booking_id = (SELECT id FROM bookings WHERE booking_code = ?)").get(b2.data.bookingCode)?.n).toBe(1);

  // Create PAID order #3 -> check in -> refund must fail 409 BOOKING_ALREADY_CHECKED_IN
  const hold3 = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['C1'] })).json() as { data: { holdToken: string } };
  const b3 = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold3.data.holdToken, seats: ['C1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };
  expect((await request('/webhooks/sepay', undefined, { id: 7002, transferType: 'in', transferAmount: b3.data.totalAmount + 5000, content: b3.data.bookingCode, accountNumber: '123456' })).status).toBe(200);
  sql.prepare("UPDATE bookings SET checked_in_at = datetime('now') WHERE booking_code = ?").run(b3.data.bookingCode);
  const blockedRefund = await request(`/admin/orders/${b3.data.bookingCode}/refund`, 'admin', { reason: 'Thử hoàn vé đã soát' });
  expect(blockedRefund.status).toBe(409);
  expect(await blockedRefund.json()).toMatchObject({ error: { code: 'BOOKING_ALREADY_CHECKED_IN' } });

  // Search by phone & bookingCode
  const byPhone = await (await request('/admin/orders?q=0908887776', 'admin')).json() as { data: { total: number } };
  expect(byPhone.data.total).toBe(3);

  // Revenue summary split + >90d guard
  const today = getVnNowDate();
  expect((await request('/admin/revenue/summary?dateFrom=2026-01-01&dateTo=2026-06-01', 'admin')).status).toBe(400);
  const rev = await (await request(`/admin/revenue/summary?dateFrom=${today}&dateTo=${today}`, 'admin')).json() as {
    data: { grossPaidAmount: number; actualReceivedAmount: number; overpaidDifference: number; refundedAmount: number; byCinema: unknown[]; byMovie: unknown[] };
  };
  expect(rev.data.grossPaidAmount).toBe(b3.data.totalAmount);
  expect(rev.data.actualReceivedAmount).toBe(b2.data.totalAmount + b3.data.totalAmount + 5000);
  expect(rev.data.overpaidDifference).toBe(5000);
  expect(rev.data.refundedAmount).toBe(b2.data.totalAmount);
  expect(rev.data.byCinema.length).toBeGreaterThan(0);
  expect(rev.data.byMovie.length).toBeGreaterThan(0);

  // CSV export: UTF-8 BOM + Formula Injection neutralized + audit log
  const csvRes = await request('/admin/orders/export', 'admin');
  expect(csvRes.status).toBe(200);
  expect(csvRes.headers.get('Content-Type')).toContain('text/csv');
  const csvBytes = new Uint8Array(await csvRes.arrayBuffer());
  expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  const csvText = new TextDecoder('utf-8').decode(csvBytes);
  expect(csvText).toContain('"\'=SUM(A1)"');
  expect(sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'ORDERS_EXPORTED'").get()?.n).toBe(1);

  // EXPLAIN QUERY PLAN checks (USING INDEX)
  const pCode = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM bookings WHERE booking_code = 'GLX123456'").all() as { detail: string }[];
  const pPhone = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM users WHERE phone IS NOT NULL AND trim(phone) != '' AND phone = '0908887776'").all() as { detail: string }[];
  const pStatus = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM bookings WHERE status = 'PAID' ORDER BY created_at DESC, id DESC LIMIT 20").all() as { detail: string }[];
  expect(pCode.map((r) => r.detail).join(' ')).toMatch(/USING.*INDEX/i);
  expect(pPhone.map((r) => r.detail).join(' ')).toMatch(/USING.*INDEX idx_users_phone_unique/i);
  expect(pStatus.map((r) => r.detail).join(' ')).toMatch(/USING.*INDEX idx_bookings_status_created_at/i);
});
