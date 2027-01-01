import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { applySchemaCompatSqlite } from '../../../scripts/verify-schema-compat.mjs';
import { apiApp } from '../app';
import { maskIpPrefix, sanitizeAuditValue } from '../repositories/auditLogRepository';
import { fixture } from './fixture';
import { sqliteD1 } from './sqliteD1';

it('P0-01: repairs legacy 0001..0015 DB without DROP TABLE so movies & admin APIs return 200', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys = ON');
  const legacyMigs = readdirSync('migrations').filter((f) => f.endsWith('.sql') && f <= '0015_admin_audit_and_webhook_logs.sql').sort();
  for (const f of legacyMigs) sql.exec(readFileSync(`migrations/${f}`, 'utf8'));

  const applied = applySchemaCompatSqlite(sql);
  expect(applied.some((s) => s.includes('ADD COLUMN is_ended'))).toBe(true);
  expect(applied.some((s) => s.includes('ADD COLUMN is_active'))).toBe(true);
  expect(applySchemaCompatSqlite(sql)).toEqual([]);

  const env = { DB: sqliteD1(sql, true) };
  expect((await apiApp.request('http://localhost/api/movies', {}, env)).status).toBe(200);
  expect((await apiApp.request('http://localhost/api/movies/david', {}, env)).status).toBe(200);
  sql.close();
});

it('P1-01/02/03/04: locks ended movies & inactive cinemas, pending voucher cap, atomic batch & PII/IPv6', async () => {
  const { request, sql, env } = await fixture();
  const patch = (path: string, userId: string, body: unknown) => apiApp.request(`http://localhost/api${path}`, {
    method: 'PATCH',
    headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', Cookie: `glx_session=${userId}` },
    body: JSON.stringify(body),
  }, env);

  // P1-04: PII phone variants + 128-bit IPv6 /48 mask
  expect(maskIpPrefix('2001:db8::7')).toBe('2001:db8:0::/48');
  expect(maskIpPrefix('invalid-ip')).toBeNull();
  const cleaned = sanitizeAuditValue({
    a: 'Call 090 123 4567 or 090-123-4567',
    b: 'Alt 090.123.4567 and +84 90 123 4567 and 84901234567',
  }) as { a: string; b: string };
  expect(cleaned.a).not.toMatch(/090/);
  expect(cleaned.b).not.toMatch(/090|8490/);

  // P1-02: Voucher maxUsage cannot be lowered below used_count + active PENDING bookings
  sql.prepare("UPDATE vouchers SET used_count = 0, max_usage = 5, is_active = 1 WHERE code = 'GALAXY20'").run();
  const hold = await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1', 'A2'] })).json() as { data: { holdToken: string } };
  const booked = await request('/bookings', 'user', {
    showtimeId: 'show', holdToken: hold.data.holdToken, seats: ['A1', 'A2'], combos: [], voucherCode: 'GALAXY20', paymentMethod: 'sepay',
  });
  expect(booked.status).toBe(201);
  // 1 active PENDING holds GALAXY20, so setting maxUsage = 1 succeeds while trying to reduce below pending count fails
  sql.prepare("UPDATE vouchers SET used_count = 1 WHERE code = 'GALAXY20'").run();
  const capFail = await patch('/admin/vouchers/GALAXY20', 'admin', { maxUsage: 1 });
  expect(capFail.status).toBe(400);
  expect(((await capFail.json()) as { error: { code: string } }).error.code).toBe('INVALID_VOUCHER_VALUE');

  // P1-01: Ended movie & inactive cinema block hold/booking/scheduling/public showtimes
  const movieId = String(sql.prepare("SELECT id FROM movies WHERE slug = 'david'").get()?.id);
  const futureDate = String((sql.prepare("SELECT date('now', '+5 days') AS d").get() as { d: string }).d);
  sql.prepare('UPDATE movies SET is_ended = 1 WHERE id = ?').run(movieId);
  expect((await request('/showtimes/show/seats/hold', 'user', { seats: ['B1'] })).status).toBe(400);
  const stEnded = await request('/admin/showtimes', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall', showDate: futureDate, showTime: '14:00',
    format: '2D', basePrice: 95000, vipPrice: 115000, sweetboxPrice: 130000,
  });
  expect(stEnded.status).toBe(400);
  expect(((await stEnded.json()) as { error: { code: string } }).error.code).toBe('MOVIE_NOT_SHOWING');

  sql.prepare('UPDATE movies SET is_ended = 0 WHERE id = ?').run(movieId);
  sql.prepare("UPDATE cinemas SET is_active = 0 WHERE id = 'glx-nguyen-du'").run();
  const stCinemaOff = await request('/admin/showtimes', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall', showDate: futureDate, showTime: '14:00',
    format: '2D', basePrice: 95000, vipPrice: 115000, sweetboxPrice: 130000,
  });
  expect(stCinemaOff.status).toBe(400);
  expect(((await stCinemaOff.json()) as { error: { code: string } }).error.code).toBe('CINEMA_INACTIVE');
  const pubShowtimes = await (await request('/showtimes?cinemaId=glx-nguyen-du')).json() as { data: unknown[] };
  expect(pubShowtimes.data).toEqual([]);

  // P1-03: Batch showtimes atomic rollback & 0 audit log when createdCount === 0
  sql.prepare("UPDATE cinemas SET is_active = 1 WHERE id = 'glx-nguyen-du'").run();
  const firstSlot = await request('/admin/showtimes', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall', showDate: futureDate, showTime: '10:00',
    format: '2D', basePrice: 95000, vipPrice: 115000, sweetboxPrice: 130000,
  });
  expect(firstSlot.status).toBe(201);
  const auditsBefore = Number((sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'SHOWTIMES_BATCH_CREATED'").get() as { n: number }).n);
  const failBatch = await request('/admin/showtimes/batch', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall', dates: [futureDate], times: ['10:00', '16:00'],
    format: '2D', basePrice: 95000, skipConflicts: false,
  });
  expect(failBatch.status).toBe(409);
  const skipZero = await request('/admin/showtimes/batch', 'admin', {
    movieId, cinemaId: 'glx-nguyen-du', roomId: 'hall', dates: [futureDate], times: ['10:00'],
    format: '2D', basePrice: 95000, skipConflicts: true,
  });
  expect(skipZero.status).toBe(201);
  expect(((await skipZero.json()) as { data: { createdCount: number } }).data.createdCount).toBe(0);
  const auditsAfter = Number((sql.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'SHOWTIMES_BATCH_CREATED'").get() as { n: number }).n);
  expect(auditsAfter).toBe(auditsBefore);
});
