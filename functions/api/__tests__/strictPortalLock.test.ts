import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { fixture } from './fixture';

it('blocks ADMIN and STAFF from all customer booking and loyalty APIs with 403 INTERNAL_ROLE_CANNOT_BOOK while preserving MEMBER and internal auth', async () => {
  const { request, env } = await fixture();
  const call = (method: string, path: string, userId: string, body?: unknown) =>
    Promise.resolve(apiApp.request('http://localhost/api' + path, {
      method,
      headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: 'glx_session=' + userId },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }, env));

  for (const roleUser of ['admin', 'staff'] as const) {
    const blocked = [
      await call('POST', '/showtimes/show/seats/hold', roleUser, { seats: ['A1'] }),
      await call('DELETE', '/showtimes/show/seats/hold', roleUser, { holdToken: '12345678' }),
      await call('POST', '/bookings/quote', roleUser, { showtimeId: 'show', seats: ['A1'], combos: [] }),
      await call('POST', '/bookings', roleUser, { showtimeId: 'show', holdToken: '12345678', seats: ['A1'], combos: [], paymentMethod: 'sepay' }),
      await call('GET', '/member/tickets', roleUser),
      await call('GET', '/member/stars', roleUser),
      await call('GET', '/member/stars-history', roleUser),
      await call('POST', '/member/stars/redeem', roleUser, { stars: 20 }),
      await call('PATCH', '/member/profile', roleUser, { name: 'Internal', phone: '0901234567' }),
    ];
    for (const res of blocked) {
      expect(res.status).toBe(403);
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe('INTERNAL_ROLE_CANNOT_BOOK');
    }

    // Internal roles still have access to /auth/me, /auth/session, and /member/change-password
    expect((await call('GET', '/auth/me', roleUser)).status).toBe(200);
    expect((await call('GET', '/auth/session', roleUser)).status).toBe(200);
    const pwdRes = await call('POST', '/member/change-password', roleUser, { currentPassword: 'wrong-password', newPassword: 'NewPassword123!', confirmPassword: 'NewPassword123!' });
    expect(pwdRes.status).toBe(400);
    expect(((await pwdRes.json()) as { error: { code: string } }).error.code).toBe('INVALID_CURRENT_PASSWORD');
  }

  // MEMBER can still hold, quote, book, check tickets/stars, redeem stars; ADMIN can still inspect & cancel
  const holdRes = await request('/showtimes/show/seats/hold', 'user', { seats: ['B1'] });
  expect(holdRes.status).toBe(200);
  const { holdToken } = ((await holdRes.json()) as { data: { holdToken: string } }).data;
  expect((await request('/bookings/quote', 'user', { showtimeId: 'show', seats: ['B1'], combos: [] })).status).toBe(200);
  const bookRes = await request('/bookings', 'user', { showtimeId: 'show', holdToken, seats: ['B1'], combos: [], paymentMethod: 'sepay' });
  expect(bookRes.status).toBe(201);
  const { bookingCode } = ((await bookRes.json()) as { data: { bookingCode: string } }).data;

  expect((await request('/member/tickets', 'user')).status).toBe(200);
  expect((await request('/member/stars', 'user')).status).toBe(200);
  expect((await request('/member/stars/redeem', 'user', { stars: 20 })).status).toBe(201);

  expect((await request(`/bookings/${bookingCode}`, 'admin')).status).toBe(200);
  expect((await request(`/bookings/${bookingCode}/cancel`, 'admin', {})).status).toBe(200);
});
