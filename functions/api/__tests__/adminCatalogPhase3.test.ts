import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { fixture } from './fixture';

it('validates Phase 3 catalog CRUD, batch showtimes, overlap cleanup, RBAC and index plans', async () => {
  const { request, sql, env } = await fixture();
  const patch = (path: string, userId: string, body: unknown) =>
    Promise.resolve(apiApp.request('http://localhost/api' + path, {
      method: 'PATCH',
      headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: 'glx_session=' + userId },
      body: JSON.stringify(body),
    }, env));

  // 1. Movies CRUD + duplicate slug + ended guard + audit_logs
  const mPayload = { slug: 'phase3-film', name: 'Phase 3 Film', duration: 100, age: 'T13', startDate: '2026-06-01', status: 'showing', isFeatured: true };
  const mRes = await request('/admin/movies', 'admin', mPayload);
  expect(mRes.status).toBe(201);
  const { data: createdMovie } = await mRes.json() as { data: { id: string } };
  expect((await request('/admin/movies', 'admin', mPayload)).status).toBe(409);
  expect((await request('/admin/movies', 'staff', { ...mPayload, slug: 'staff-film' })).status).toBe(403);
  expect((await patch(`/admin/movies/${createdMovie.id}`, 'admin', { name: 'Phase 3 Film V2', isFeatured: false })).status).toBe(200);

  const david = sql.prepare("SELECT id FROM movies WHERE slug = 'david'").get() as { id: string };
  expect((await patch(`/admin/movies/${david.id}`, 'admin', { status: 'ended' })).status).toBe(409);

  // 2. Cinemas & Rooms CRUD + active booking structural guard
  const cRes = await request('/admin/cinemas', 'admin', { slug: 'glx-phase3', name: 'Galaxy Phase 3', region: 'TP.HCM', address: '123 Test', lat: 10.77, lng: 106.7 });
  expect(cRes.status).toBe(201);
  const { data: createdCinema } = await cRes.json() as { data: { id: string } };
  expect((await patch(`/admin/cinemas/${createdCinema.id}`, 'admin', { address: '456 Updated' })).status).toBe(200);

  const rRes = await request('/admin/rooms', 'admin', { cinemaId: createdCinema.id, name: 'P1', format: '2D Phụ Đề', rowsCount: 8, colsCount: 10 });
  expect(rRes.status).toBe(201);
  const { data: createdRoom } = await rRes.json() as { data: { id: string } };
  expect((await request('/admin/rooms', 'staff', { cinemaId: createdCinema.id, name: 'P2', format: '2D', rowsCount: 8, colsCount: 10 })).status).toBe(403);

  // Create PAID booking on fixture showtime ('show' in 'hall') -> blocks structural room change & showtime CANCELLED
  const hold = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1'] })).json() as { data: { holdToken: string } };
  const bk = await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold.data.holdToken, seats: ['A1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } };
  expect((await request('/webhooks/sepay', undefined, { id: 8001, transferType: 'in', transferAmount: bk.data.totalAmount, content: bk.data.bookingCode, accountNumber: '123456' })).status).toBe(200);
  expect((await patch('/admin/rooms/hall', 'admin', { rowsCount: 12 })).status).toBe(409);
  expect((await patch('/admin/showtimes/show/status', 'admin', { status: 'CANCELLED', reason: 'Test hủy suất chiếu' })).status).toBe(409);
  expect((await patch('/admin/showtimes/show/status', 'admin', { status: 'CLOSED' })).status).toBe(200);
  expect((await patch('/admin/showtimes/show/status', 'admin', { status: 'OPEN' })).status).toBe(200);

  // 3. Batch Showtimes (skipConflicts: false -> 409; true -> creates valid & skips midnight conflict)
  const d1 = (sql.prepare("SELECT date('now', '+5 days') AS d").get() as { d: string }).d;
  const d2 = (sql.prepare("SELECT date('now', '+6 days') AS d").get() as { d: string }).d;
  const batchBase = { movieId: createdMovie.id, cinemaId: createdCinema.id, roomId: createdRoom.id, dates: [d1, d2], times: ['23:00', '00:10', '14:00'], format: '2D Phụ Đề', basePrice: 95000 };
  const failBatch = await request('/admin/showtimes/batch', 'admin', { ...batchBase, skipConflicts: false });
  expect(failBatch.status).toBe(409);
  expect(sql.prepare('SELECT COUNT(*) AS n FROM showtimes WHERE room_id = ?').get(createdRoom.id)?.n).toBe(0);

  const okBatch = await (await request('/admin/showtimes/batch', 'admin', { ...batchBase, skipConflicts: true })).json() as { data: { createdCount: number; skippedConflicts: unknown[] } };
  expect(okBatch.data.createdCount).toBe(5);
  expect(okBatch.data.skippedConflicts.length).toBe(1);

  // STAFF read-only showtimes hides prices
  const staffSt = await (await request('/admin/showtimes?page=1&limit=10', 'staff')).json() as { data: { items: Record<string, unknown>[] } };
  expect(staffSt.data.items.length).toBeGreaterThan(0);
  expect(staffSt.data.items[0].basePrice).toBeUndefined();

  // 4. Overlap scanner & safe cleanup (dryRun vs execute, preserves PAID showtime)
  sql.prepare(`INSERT INTO showtimes(id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
    SELECT 'show-clash', movie_id, cinema_id, room_id, show_date, '10:30', format, base_price, vip_price, sweetbox_price, 'OPEN' FROM showtimes WHERE id = 'show'`).run();
  const scan = await (await request('/admin/showtimes/overlaps', 'admin')).json() as { data: { totalOverlapPairs: number; cleanableCount: number } };
  expect(scan.data.totalOverlapPairs).toBeGreaterThanOrEqual(1);
  expect(scan.data.cleanableCount).toBeGreaterThanOrEqual(1);

  const dry = await (await request('/admin/showtimes/cleanup-overlaps', 'admin', { dryRun: true })).json() as { data: { cleanedCount: number } };
  expect(dry.data.cleanedCount).toBe(0);
  const exec = await (await request('/admin/showtimes/cleanup-overlaps', 'admin', { dryRun: false })).json() as { data: { cleanedCount: number } };
  expect(exec.data.cleanedCount).toBeGreaterThanOrEqual(1);
  expect(sql.prepare("SELECT status FROM showtimes WHERE id = 'show'").get()?.status).toBe('OPEN');
  expect(sql.prepare("SELECT status FROM showtimes WHERE id = 'show-clash'").get()?.status).toBe('CANCELLED');

  // 5. Combos CRUD + Voucher pagination/scope + Audit logs + EXPLAIN QUERY PLAN
  const cbRes = await request('/admin/combos', 'admin', { name: 'Combo Phase 3', description: 'Test', price: 99000, imageUrl: '/fallback-banner.svg' });
  expect(cbRes.status).toBe(201);
  const { data: combo } = await cbRes.json() as { data: { id: string } };
  expect((await patch(`/admin/combos/${combo.id}`, 'admin', { isActive: false })).status).toBe(200);
  const vPaged = await (await request('/admin/vouchers?page=1&limit=10&scope=PUBLIC', 'admin')).json() as { data: { items: unknown[]; total: number } };
  expect(vPaged.data.total).toBeGreaterThanOrEqual(1);
  expect(sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action IN ('MOVIE_CREATED','CINEMA_CREATED','ROOM_CREATED','SHOWTIMES_BATCH_CREATED','SHOWTIMES_OVERLAP_CLEANED','COMBO_CREATED')").get()?.n).toBe(6);

  const planSt = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM showtimes WHERE room_id = 'hall' AND status = 'OPEN' AND show_date >= '2026-01-01'").all() as { detail: string }[];
  expect(planSt.map((r) => r.detail).join(' ')).toMatch(/USING (COVERING )?INDEX idx_showtimes_(room_status_date|status_room_date)/);
  const planMv = sql.prepare("EXPLAIN QUERY PLAN SELECT id FROM movies WHERE status = 'showing' AND is_ended = 0 ORDER BY is_featured DESC, start_date DESC").all() as { detail: string }[];
  expect(planMv.map((r) => r.detail).join(' ')).toContain('idx_movies_status_featured');
});
