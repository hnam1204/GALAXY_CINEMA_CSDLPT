import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { fixture } from './fixture';

it('P2-01..07 & P3-01: user status idempotency, admin cancel rate-limit, calendar dates, E-Voucher isActive, VI errors & SePay trim', async () => {
  const { request, sql, env } = await fixture();
  const patch = (path: string, userId: string, body: unknown) => apiApp.request(`http://localhost/api${path}`, {
    method: 'PATCH',
    headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: `glx_session=${userId}` },
    body: JSON.stringify(body),
  }, env);

  // P2-02: Admin cancelling customer order via /bookings/:code/cancel hits admin-cancel rate_limits bucket
  const hold = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1'] })).json() as { data: { holdToken: string } };
  const created = await (await request('/bookings', 'user', {
    showtimeId: 'show', holdToken: hold.data.holdToken, seats: ['A1'], combos: [], paymentMethod: 'sepay',
  })).json() as { data: { bookingCode: string } };
  expect((await request(`/bookings/${created.data.bookingCode}/cancel`, 'admin', {})).status).toBe(200);
  const rl = sql.prepare("SELECT attempts FROM auth_rate_limits WHERE rate_key = 'admin-cancel:admin'").get() as { attempts: number } | undefined;
  expect(Number(rl?.attempts ?? 0)).toBeGreaterThanOrEqual(1);

  // P2-01: Locking an already-locked MEMBER returns 409 USER_STATUS_UNCHANGED (NOT LAST_ADMIN_PROTECTED) & 0 duplicate audit
  expect((await patch('/admin/users/user/status', 'admin', { isActive: false, reason: 'Khóa tài khoản vi phạm' })).status).toBe(200);
  const lockAgain = await patch('/admin/users/user/status', 'admin', { isActive: false, reason: 'Khóa lần hai' });
  expect(lockAgain.status).toBe(409);
  expect(((await lockAgain.json()) as { error: { code: string } }).error.code).toBe('USER_STATUS_UNCHANGED');
  const disabledLogs = Number((sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'USER_DISABLED' AND target_id = 'user'").get() as { n: number }).n);
  expect(disabledLogs).toBe(1);
  expect((await patch('/admin/users/user/status', 'admin', { isActive: true })).status).toBe(200);

  // P2-03: Invalid calendar date 2027-02-31 rejected with 400 INVALID_VOUCHER_DATES
  const badDate = await patch('/admin/vouchers/GALAXY20', 'admin', { validTo: '2027-02-31' });
  expect(badDate.status).toBe(400);
  expect(((await badDate.json()) as { error: { code: string } }).error.code).toBe('INVALID_VOUCHER_DATES');

  // P2-04: Personal E-Voucher returns isActive: false when disabled and nullable expiresAt
  sql.prepare(
    `INSERT INTO vouchers (code, discount_type, value, min_order, max_usage, used_count, valid_from, valid_to, is_active, owner_user_id)
     VALUES ('STAR-OFF1', 'FIXED', 20000, 30000, 1, 0, datetime('now'), NULL, 0, 'user')`,
  ).run();
  const detail = await (await request('/admin/users/user', 'admin')).json() as {
    data: { redeemedVouchers: { code: string; isActive: boolean; expiresAt: string | null }[] };
  };
  const ev = detail.data.redeemedVouchers.find((v) => v.code === 'STAR-OFF1');
  expect(ev).toMatchObject({ code: 'STAR-OFF1', isActive: false, expiresAt: null });

  // P2-05: Unfiltered /api/admin/movies maps is_ended = 1 -> status: 'ended'
  const movieId = String(sql.prepare("SELECT id FROM movies WHERE slug = 'david'").get()?.id);
  sql.prepare('UPDATE movies SET is_ended = 1 WHERE id = ?').run(movieId);
  const moviesAll = await (await request('/admin/movies', 'admin')).json() as { data: { id: string; status: string }[] };
  expect(moviesAll.data.find((m) => m.id === movieId)?.status).toBe('ended');

  // P2-07: limit=51 returns Vietnamese error message across admin list endpoints
  for (const url of ['/admin/orders?limit=51', '/admin/users?limit=51', '/admin/movies?limit=51', '/admin/showtimes?limit=51']) {
    const res = await request(url, 'admin');
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('INVALID_QUERY');
    expect(body.error.message).toBe('Tham số truy vấn không hợp lệ.');
  }

  // P3-01: Padded SePay eventId rejected before trim()
  const padded = await request('/webhooks/sepay', undefined, {
    id: ' 999888 ', transferType: 'in', transferAmount: 95000, content: 'GLX000000', accountNumber: '123456',
  });
  expect(padded.status).toBe(400);
});
