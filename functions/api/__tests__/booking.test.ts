import { expect, it } from 'vitest';
import { cancelPendingBooking } from '../repositories/bookingLifecycleRepository';
import { createPendingBookingAtomic } from '../repositories/bookingCreationRepository';
import { calculateBookingQuote } from '../lib/bookingPricing';
import { fixture } from './fixture';

async function order() {
  const data = await fixture();
  data.sql.exec(`
    INSERT INTO bookings(id, booking_code, user_id, showtime_id, subtotal, total_amount, payment_method, status, expires_at)
    VALUES ('b','GLXABC234','user','show',100000,100000,'sepay','PENDING',datetime('now','+5 minutes'));
    INSERT INTO booking_seats VALUES ('seat','b','show','A1','standard',100000);
  `);
  return data;
}

it('A3 denies staff cancellation, private QR and revenue while owner/admin can read', async () => {
  const { sql, request } = await order();
  const path = '/bookings/GLXABC234';
  const cancel = await request(path + '/cancel', 'staff', {});
  expect(cancel.status).toBe(403);
  expect(await cancel.json()).toMatchObject({ error: { code: 'FORBIDDEN' } });
  expect(sql.prepare('SELECT status FROM bookings').get()?.status).toBe('PENDING');
  sql.exec("UPDATE bookings SET status='PAID', qr_token='ticket'");
  for (const suffix of ['', '/status']) {
    const denied = await request(path + suffix, 'staff');
    expect(denied.status).toBe(403);
    expect(await denied.text()).not.toContain('qrToken');
    for (const id of ['user', 'admin']) {
      expect(await (await request(path + suffix, id)).json()).toMatchObject({ data: { qrToken: 'ticket' } });
    }
  }
  expect(await (await request('/admin/stats', 'staff')).text()).not.toMatch(/totalRevenue|totalAmount/);
  expect(await (await request('/admin/stats', 'admin')).json()).toMatchObject({ data: { totalRevenue: 100000 } });
});

it('A6 releases seats once and preserves the snapshot in both history and detail', async () => {
  const { sql, request } = await order();
  const endpoint = '/bookings/GLXABC234';
  const results = await Promise.all(['user', 'admin'].map((id) => request(endpoint + '/cancel', id, {})));
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(sql.prepare('SELECT count(*) n FROM booking_seats').get()?.n).toBe(0);
  const ticket = { seats: ['A1'], status: 'CANCELLED', qrToken: null };
  expect(await (await request(endpoint, 'user')).json()).toMatchObject({ data: { ...ticket, seatTotal: 100000 } });
  expect(await (await request('/member/tickets', 'user')).json()).toMatchObject({ data: [ticket] });
});

it('A6 stale cancellation cannot delete a paid seat', async () => {
  const { sql, db } = await order();
  sql.exec("UPDATE bookings SET status='PAID'");
  await expect(cancelPendingBooking(db, 'b')).rejects.toMatchObject({ status: 409, code: 'BOOKING_NOT_PENDING' });
  expect(sql.prepare('SELECT seat_code FROM booking_seats').get()?.seat_code).toBe('A1');
});

it('A6 rechecks balance and PENDING under the write lock without consuming the losing hold', async () => {
  const { sql, db } = await order();
  sql.exec("INSERT INTO seat_holds VALUES ('hold','show','A2','holdtoken','user',datetime('now','+8 minutes'),datetime('now'))");
  const quote = calculateBookingQuote({
    seats: ['A2'], requestedCombos: [], comboCatalog: [], availableStars: 100, useStars: 20, isAuthenticated: true,
    seatPrices: { basePrice: 100000, vipPrice: 120000, sweetboxPrice: 200000 },
  });
  const create = () => createPendingBookingAtomic(db, {
    id: 'new', bookingCode: 'GLXNEW123', userId: 'user', showtimeId: 'show', holdToken: 'holdtoken', paymentMethod: 'sepay', quote,
  });
  await expect(create()).rejects.toMatchObject({ code: 'ACTIVE_PENDING_BOOKING' });
  await cancelPendingBooking(db, 'b');
  sql.exec("UPDATE stars_ledger SET delta = 0");
  await expect(create()).rejects.toMatchObject({ code: 'INSUFFICIENT_STARS' });
  expect(sql.prepare('SELECT count(*) n FROM seat_holds').get()?.n).toBe(1);
  sql.exec('UPDATE stars_ledger SET delta = 20');
  await expect(create()).resolves.toHaveProperty('expiresAt');
  expect(sql.prepare("SELECT count(*) n FROM bookings WHERE status='PENDING'").get()?.n).toBe(1);
});

it('A5 uses real clock times, required rooms and half-open intervals across midnight', async () => {
  const { request, sql } = await fixture();
  const slot = sql.prepare("SELECT movie_id, show_date, date(show_date,'+1 day') tomorrow FROM showtimes WHERE id='show'").get()!;
  const create = (showTime: string, showDate = slot.show_date, roomId = 'hall', cinemaId = 'glx-nguyen-du') =>
    request('/admin/showtimes', 'admin', {
      movieId: slot.movie_id, cinemaId, roomId, showDate, showTime, format: '2D',
      basePrice: 100000, vipPrice: 120000, sweetboxPrice: 200000,
    });
  expect((await create('24:60')).status).toBe(400);
  expect((await create('10:06', slot.show_date, '')).status).toBe(400);
  expect((await create('10:06', slot.show_date, 'hall', 'elsewhere')).status).toBe(400);
  const clash = await create('10:06');
  expect(clash.status).toBe(409);
  expect(await clash.json()).toMatchObject({ error: { code: 'SHOWTIME_CONFLICT' } });
  expect((await create('12:20')).status).toBe(409);
  expect((await create('12:21')).status).toBe(201);
  expect((await create('23:50')).status).toBe(201);
  expect((await create('01:00', slot.tomorrow)).status).toBe(409);
  expect((await create('02:06', slot.tomorrow)).status).toBe(201);
});
