import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { fixture } from './fixture';

it('validates Đợt 2 Deep Cinema Ops: movie metadata, room seat-map maintenance lock, 3-tier batch pricing, seat drawer, percent voucher cap & combo categories', async () => {
  const { request, sql, env } = await fixture();
  const patch = (path: string, userId: string, body: unknown) =>
    Promise.resolve(apiApp.request('http://localhost/api' + path, {
      method: 'PATCH',
      headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: 'glx_session=' + userId },
      body: JSON.stringify(body),
    }, env));

  // 1. Movie full metadata + quick isFeatured toggle
  const mvRes = await request('/admin/movies', 'admin', {
    slug: 'deep-ops-film', name: 'Deep Ops Film', duration: 128, age: 'T16', startDate: '2026-07-01',
    status: 'showing', isFeatured: false, isImax: true, country: 'Việt Nam',
    categories: ['Hành Động', 'Khoa Học'], directors: ['Đạo Diễn A'], actors: ['Diễn Viên B'], producers: ['Galaxy Studio'],
    trailer: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  });
  expect(mvRes.status).toBe(201);
  const { data: mv } = await mvRes.json() as { data: { id: string } };
  expect((await patch(`/admin/movies/${mv.id}`, 'admin', { isFeatured: true })).status).toBe(200);
  const mvList = await (await request('/admin/movies?page=1&q=deep-ops-film', 'admin')).json() as { data: { items: Array<{ isFeatured: boolean; isImax: boolean; country: string; categories: string[] }> } };
  expect(mvList.data.items[0].isFeatured).toBe(true);
  expect(mvList.data.items[0].isImax).toBe(true);
  expect(mvList.data.items[0].country).toBe('Việt Nam');
  expect(mvList.data.items[0].categories).toEqual(['Hành Động', 'Khoa Học']);

  // 2. Room seat-map maintenance lock: existing PAID A1 stays intact, disabled E7 blocked on hold & booking
  const holdA1 = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1'] })).json() as { data: { holdToken: string } };
  const bkA1 = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: holdA1.data.holdToken, seats: ['A1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };
  expect((await request('/webhooks/sepay', undefined, { id: 9101, transferType: 'in', transferAmount: bkA1.data.totalAmount, content: bkA1.data.bookingCode, accountNumber: '123456' })).status).toBe(200);

  expect((await patch('/admin/rooms/hall/seat-map', 'staff', { disabledSeats: ['E7'], seatConfig: null })).status).toBe(403);
  const smRes = await patch('/admin/rooms/hall/seat-map', 'admin', {
    disabledSeats: ['E7'],
    seatConfig: { vipRows: ['D', 'E', 'F'], sweetboxRows: ['I'] },
  });
  expect(smRes.status).toBe(200);

  const publicSeats = await (await request('/showtimes/show/seats', 'user')).json() as { data: { disabledSeats: string[]; soldSeats: string[] } };
  expect(publicSeats.data.disabledSeats).toEqual(['E7']);
  expect(publicSeats.data.soldSeats).toContain('A1');

  const holdDisabled = await request('/showtimes/show/seats/hold', 'user', { seats: ['E7'] });
  expect(holdDisabled.status).toBe(400);
  expect(((await holdDisabled.json()) as { error: { code: string } }).error.code).toBe('SEAT_DISABLED');
  expect((await patch('/admin/rooms/hall/seat-map', 'admin', { disabledSeats: ['E7', 'A1'] })).status).toBe(409);
  expect((await request('/admin/movies', 'admin', { slug: 'xss-tr', name: 'XSS Tr', duration: 90, age: 'P', startDate: '2026-08-01', status: 'showing', trailer: 'javascript:alert(1)' })).status).toBe(400);
  expect((await request('/admin/showtimes/batch', 'admin', { movieId: mv.id, cinemaId: 'glx-nguyen-du', roomId: 'hall', dates: ['2027-02-01'], times: ['12:00'], format: '2D', basePrice: 120000, vipPrice: 90000, skipConflicts: true })).status).toBe(400);
  const customVipQ = await (await request('/bookings/quote', 'user', { showtimeId: 'show', seats: ['D5'], combos: [] })).json() as { data: { seatTotal: number } };
  expect(customVipQ.data.seatTotal).toBe(120000);
  const customStdQ = await (await request('/bookings/quote', 'user', { showtimeId: 'show', seats: ['G5'], combos: [] })).json() as { data: { seatTotal: number } };
  expect(customStdQ.data.seatTotal).toBe(100000);

  // 3. Admin & STAFF Showtime Seat Map Drawer (no financial fields) + 3-tier batch pricing
  const staffMap = await (await request('/admin/showtimes/show/seat-map', 'staff')).json() as { data: { paidSeats: string[]; disabledSeats: string[]; basePrice?: number } };
  expect(staffMap.data.paidSeats).toContain('A1');
  expect(staffMap.data.disabledSeats).toEqual(['E7']);
  expect(staffMap.data.basePrice).toBeUndefined();

  const d1 = (sql.prepare("SELECT date('now', '+8 days') AS d").get() as { d: string }).d;
  const batchRes = await request('/admin/showtimes/batch', 'admin', {
    movieId: mv.id, cinemaId: 'glx-nguyen-du', roomId: 'hall', dates: [d1], times: ['15:00'],
    format: 'IMAX', basePrice: 120000, vipPrice: 150000, sweetboxPrice: 280000, skipConflicts: true,
  });
  expect(batchRes.status).toBe(201);
  const stRow = sql.prepare('SELECT base_price, vip_price, sweetbox_price FROM showtimes WHERE movie_id = ? LIMIT 1').get(mv.id) as { base_price: number; vip_price: number; sweetbox_price: number };
  expect(stRow).toEqual({ base_price: 120000, vip_price: 150000, sweetbox_price: 280000 });

  // 4. PERCENT voucher with maxDiscount cap + Combo category & sortOrder
  const vRes = await request('/admin/vouchers', 'admin', {
    code: 'OPS50CAP', discountType: 'PERCENT', value: 50, minOrder: 80000, maxDiscount: 30000,
    maxUsage: 50, validFrom: '2026-01-01', validTo: '2028-12-31',
  });
  expect(vRes.status).toBe(201);
  const quote = await (await request('/bookings/quote', 'user', { showtimeId: 'show', seats: ['B1', 'B2'], combos: [], voucherCode: 'OPS50CAP' })).json() as { data: { voucherDiscount: number } };
  expect(quote.data.voucherDiscount).toBe(30000);

  const cbRes = await request('/admin/combos', 'admin', { name: 'Bắp Caramel Lớn', description: 'Bắp ngọt', price: 65000, category: 'POPCORN', sortOrder: 1 });
  expect(cbRes.status).toBe(201);
  const cbData = (await cbRes.json()) as { data: { category: string; sortOrder: number } };
  expect(cbData.data.category).toBe('POPCORN');
  expect(cbData.data.sortOrder).toBe(1);
});
