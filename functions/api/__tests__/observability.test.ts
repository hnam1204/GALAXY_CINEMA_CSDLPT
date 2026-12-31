import { expect, it, vi } from 'vitest';
import { fixture } from './fixture';
import { paymentDetails } from '../routes/bookingRouteShared';

it('B3 distinguishes anonymous probes from a protected identity lookup', async () => {
  const { request } = await fixture();
  expect(await (await request('/auth/session')).json()).toMatchObject({ data: { user: null } });
  expect((await request('/auth/me')).status).toBe(401);
  expect(await (await request('/auth/session', 'user')).json()).toMatchObject({ data: { user: { id: 'user' } } });
  expect((await request('/auth/forgot-password', undefined, { email: 'user@example.test' })).status).toBe(503);
});

it('B4 missing bank settings prevent QR issuance and creation of an unusable order', async () => {
  const { request, sql, env } = await fixture();
  env.SEPAY_BANK_CODE = '  ';
  expect(() => paymentDetails(env, 'GLXABC234', 100000)).toThrow(/chưa sẵn sàng/);
  const response = await request('/bookings', 'user', {
    seats: ['A1'], holdToken: 'synthetic', showtimeId: 'show', paymentMethod: 'sepay',
  });
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ error: { code: 'SERVER_MISCONFIGURED' } });
  expect(sql.prepare('SELECT count(*) n FROM bookings').get()?.n).toBe(0);
});

it('B7 performs one password derivation even for an unknown account and never starts a session', async () => {
  const { request, sql } = await fixture();
  const derive = vi.spyOn(crypto.subtle, 'deriveBits');
  try {
    const result = await request('/auth/login', undefined, { email: 'absent@example.test', password: crypto.randomUUID() });
    expect(result.status).toBe(401);
    expect(derive).toHaveBeenCalledTimes(1);
    expect(result.headers.get('Set-Cookie')).toBeNull();
    expect(sql.prepare('SELECT count(*) n FROM sessions').get()?.n).toBe(3);
  } finally { derive.mockRestore(); }
});

it('B5 correlates errors by generated ID and safe route template, without payload, token or booking code', async () => {
  const { request } = await fixture();
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined);
  try {
    const response = await request('/bookings/GLXABC234/cancel?token=sensitive', 'staff', { email: 'private@example.test' });
    expect(response.status).toBe(404);
    const requestId = response.headers.get('X-Request-Id');
    expect(requestId).toBeTruthy();
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const record = String(log.mock.calls[0][0]);
    expect(record).not.toMatch(/GLXABC234|sensitive|private|glx_session|staff/);
    const parsed = JSON.parse(record) as { durationMs: number };
    expect(parsed.durationMs).toBeGreaterThanOrEqual(0);
    expect(parsed).toEqual({
      requestId, method: 'POST', path: '/api/bookings/:code/cancel',
      status: 404, errorCode: 'BOOKING_NOT_FOUND', durationMs: parsed.durationMs,
    });
  } finally { log.mockRestore(); }
});

it('B7 enforces account-scoped limits without deleting other sessions or unrelated counters', async () => {
  const { sql, request } = await fixture();
  for (const [route, key, limit] of [
    ['/member/change-password', 'password', 5], ['/member/stars/redeem', 'redeem', 10],
    ['/showtimes/show/seats/hold', 'hold', 60],
  ] as const) {
    sql.prepare("INSERT INTO auth_rate_limits VALUES (?, ?, datetime('now','+1 minute'))").run(key + ':user', limit);
    const stopped = await request(route, 'user', { seats: ['A1'] });
    expect(stopped.status).toBe(429);
    expect(Number(stopped.headers.get('Retry-After'))).toBeGreaterThan(0);
  }
  expect(sql.prepare('SELECT count(*) n FROM sessions').get()?.n).toBe(3);
});
