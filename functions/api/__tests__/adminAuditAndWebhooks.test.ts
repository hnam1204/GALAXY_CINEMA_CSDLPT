import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { fixture } from './fixture';
import { maskIpPrefix, sanitizeAuditValue } from '../repositories/auditLogRepository';

it('masks IPs and strips sensitive fields from audit payloads', () => {
  expect(maskIpPrefix('203.113.152.44')).toBe('203.113.152.0/24');
  expect(maskIpPrefix('2001:db8:85a3::8a2e:370:7334')).toBe('2001:db8:85a3::/48');
  expect(sanitizeAuditValue({
    bookingCode: 'GLX123456', passwordHash: 'x', qrToken: 'y', secret: 'z',
    nested: { token: 't', note: 'ok' },
  })).toEqual({ bookingCode: 'GLX123456', nested: { note: 'ok' } });
});

it('records audit_logs for admin writes, webhook_logs for SePay outcomes, and enforces RBAC + pagination', async () => {
  const { request, sql, env } = await fixture();

  // 1. Voucher create + toggle -> audit_logs
  const todayStr = String((sql.prepare("SELECT date('now') AS d").get() as { d: string }).d);
  const nextYearStr = String((sql.prepare("SELECT date('now', '+365 days') AS d").get() as { d: string }).d);
  const vRes = await request('/admin/vouchers', 'admin', {
    code: 'AUD20', discountType: 'FIXED', value: 20000, minOrder: 50000,
    maxUsage: 10, validFrom: todayStr, validTo: nextYearStr,
  }, { 'CF-Connecting-IP': '10.20.30.40' });
  expect(vRes.status).toBe(201);
  const patchRes = await apiApp.request('http://localhost/api/admin/vouchers/AUD20', {
    method: 'PATCH',
    headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: 'glx_session=admin' },
    body: JSON.stringify({ isActive: false }),
  }, env);
  expect(patchRes.status).toBe(200);

  // 2. Showtime create -> audit_logs
  const movieId = String(sql.prepare("SELECT id FROM movies WHERE slug = 'david'").get()?.id);
  const futureDate = String((sql.prepare("SELECT date('now', '+3 days') AS d").get() as { d: string }).d);
  const stRes = await request('/admin/showtimes', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall',
    showDate: futureDate, showTime: '15:00', format: '2D',
    basePrice: 95000, vipPrice: 115000, sweetboxPrice: 130000,
  });
  expect(stRes.status).toBe(201);

  // 3. Webhook REJECTED (bad auth), MATCHED, DUPLICATE, LATE_PAYMENT_NEEDS_REFUND
  const rej = await request('/webhooks/sepay', undefined, { id: 901, transferType: 'in', transferAmount: 100000, content: 'GLX000000', accountNumber: '123456' }, { Authorization: 'Apikey wrong' });
  expect(rej.status).toBe(401);

  const hold = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1'] })).json() as { data: { holdToken: string } };
  const booked = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold.data.holdToken, seats: ['A1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };
  const hookPayload = { id: 902, transferType: 'in', transferAmount: booked.data.totalAmount, content: booked.data.bookingCode, accountNumber: '123456' };
  expect((await request('/webhooks/sepay', undefined, hookPayload)).status).toBe(200);
  expect((await request('/webhooks/sepay', undefined, hookPayload)).status).toBe(200); // DUPLICATE

  // Late payment on already-PAID booking with new tx id -> LATE_PAYMENT_NEEDS_REFUND
  expect((await request('/webhooks/sepay', undefined, { ...hookPayload, id: 903 })).status).toBe(200);

  // Resolve the LATE_PAYMENT alert -> audit_logs PAYMENT_ALERT_RESOLVED
  const alertRow = sql.prepare("SELECT id FROM payment_transactions WHERE status = 'LATE_PAYMENT_NEEDS_REFUND' LIMIT 1").get() as { id: string };
  expect(alertRow?.id).toBeTruthy();
  expect((await request(`/admin/payment-alerts/${alertRow.id}/resolve`, 'admin', { note: 'Đã hoàn tiền qua ngân hàng', markRefunded: false })).status).toBe(200);

  // 4. RBAC: MEMBER & STAFF blocked on audit-logs & webhook-logs
  for (const roleUser of ['user', 'staff']) {
    expect((await request('/admin/audit-logs', roleUser)).status).toBe(403);
    expect((await request('/admin/webhook-logs', roleUser)).status).toBe(403);
  }

  // 5. STAFF stats omits all money fields; ADMIN stats includes dailyRevenue7d (7 days)
  const staffStats = await (await request('/admin/stats', 'staff')).json() as { data: Record<string, unknown> };
  expect(staffStats.data.totalRevenue).toBeUndefined();
  expect(staffStats.data.todayPaidRevenue).toBeUndefined();
  expect(staffStats.data.dailyRevenue7d).toBeUndefined();
  expect(typeof staffStats.data.openAlertsCount).toBe('number');

  const adminStats = await (await request('/admin/stats', 'admin')).json() as { data: { dailyRevenue7d: unknown[]; todayPaidRevenue: number } };
  expect(adminStats.data.dailyRevenue7d).toHaveLength(7);
  expect(adminStats.data.todayPaidRevenue).toBeGreaterThanOrEqual(booked.data.totalAmount);

  // 6. Paginated audit-logs & webhook-logs for ADMIN
  const auditList = await (await request('/admin/audit-logs?page=1&limit=10', 'admin')).json() as { data: { items: { action: string; ipPrefix: string | null }[]; total: number } };
  const actions = auditList.data.items.map((i) => i.action);
  expect(actions).toContain('VOUCHER_CREATED');
  expect(actions).toContain('SHOWTIME_CREATED');
  expect(actions).toContain('PAYMENT_ALERT_RESOLVED');
  expect(auditList.data.items.find((i) => i.action === 'VOUCHER_CREATED')?.ipPrefix).toBe('10.20.30.0/24');

  const hookList = await (await request('/admin/webhook-logs?page=1&limit=10', 'admin')).json() as { data: { items: { outcome: string }[]; total: number } };
  const outcomes = hookList.data.items.map((i) => i.outcome);
  expect(outcomes).toEqual(expect.arrayContaining(['REJECTED', 'MATCHED', 'DUPLICATE', 'LATE_PAYMENT_NEEDS_REFUND']));

  // 7. EXPLAIN QUERY PLAN uses index (0 SCAN TABLE)
  const auditPlan = sql.prepare('EXPLAIN QUERY PLAN SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 0').all() as { detail: string }[];
  const hookPlan = sql.prepare('EXPLAIN QUERY PLAN SELECT * FROM webhook_logs ORDER BY received_at DESC, id DESC LIMIT 20 OFFSET 0').all() as { detail: string }[];
  expect(auditPlan.map((r) => r.detail).join(' ')).toMatch(/USING INDEX idx_audit_logs_created/);
  expect(hookPlan.map((r) => r.detail).join(' ')).toMatch(/USING INDEX idx_webhook_logs_received/);
});
