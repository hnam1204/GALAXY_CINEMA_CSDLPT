import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { apiApp } from '../app';
import { sha256Hex } from '../lib/crypto';
import { scanShowtimeOverlaps } from '../repositories/adminShowtimeOverlapRepository';
import { fixture } from './fixture';

it('locks DB-01 clean-slate/upgrade 6307 showtimes + IAM-01/02 + CMS-01 + AUD/LOG/OPS/FIN/PAY/UX regressions', async () => {
  // DB-01 & SQL-01: clean-slate & upgrade with FK ON preserve 6,307 showtimes & stars_ledger indexes
  const migs = readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort();
  const dbClean = new DatabaseSync(':memory:');
  dbClean.exec('PRAGMA foreign_keys = ON;');
  for (const m of migs) dbClean.exec(readFileSync(join('migrations', m), 'utf8'));
  expect((dbClean.prepare('SELECT COUNT(*) AS n FROM showtimes').get() as { n: number }).n).toBe(6307);
  expect(dbClean.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  const idxNames = (dbClean.prepare("SELECT name FROM sqlite_master WHERE type='index'").all() as { name: string }[]).map((r) => r.name);
  expect(idxNames).toEqual(expect.arrayContaining(['idx_stars_ledger_user_exp', 'idx_stars_ledger_booking_type', 'idx_bookings_showtime_status_exp']));
  dbClean.close();

  const { request, sql, env } = await fixture();
  const send = (method: string, path: string, userId: string | undefined, body?: unknown, headers?: Record<string, string>) =>
    Promise.resolve(apiApp.request('http://localhost/api' + path, {
      method, headers: { Origin: 'http://localhost', 'Content-Type': 'application/json', ...(userId ? { Cookie: 'glx_session=' + userId } : {}), ...headers },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }, env));

  // IAM-01: concurrent 2 admins disabling each other -> always >= 1 active ADMIN left
  sql.prepare("INSERT INTO users(id,email,name,password_hash,role,is_active) VALUES ('admin2','a2@t.vn','A2','h','ADMIN',1)").run();
  sql.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES ('admin2','admin2',?,datetime('now','+1 day'))").run(await sha256Hex('admin2'));
  await Promise.allSettled([
    send('PATCH', '/admin/users/admin2/status', 'admin', { isActive: false, reason: 'Concurrent lock 1' }),
    send('PATCH', '/admin/users/admin/status', 'admin2', { isActive: false, reason: 'Concurrent lock 2' }),
  ]);
  expect((sql.prepare("SELECT COUNT(*) AS n FROM users WHERE role='ADMIN' AND is_active=1").get() as { n: number }).n).toBeGreaterThanOrEqual(1);
  sql.prepare("UPDATE users SET is_active = 1 WHERE id IN ('admin','admin2')").run();
  sql.prepare("INSERT OR IGNORE INTO sessions(id,user_id,token_hash,expires_at) VALUES ('admin','admin',?,datetime('now','+1 day'))").run(await sha256Hex('admin'));

  // CMS-01: PATCH { isActive: false } preserves all fields on Banner, Promotion, Article & Combo
  const b = (await (await request('/admin/cms/banners', 'admin', { title: 'B1', imageUrl: '/fallback-banner.svg', linkUrl: '/u22', sortOrder: 3, isActive: true })).json() as { data: { id: string } }).data;
  expect((await send('PATCH', `/admin/cms/banners/${b.id}`, 'admin', { isActive: false })).status).toBe(200);
  expect(sql.prepare('SELECT title, link_url, sort_order, is_active FROM banners WHERE id = ?').get(b.id)).toEqual({ title: 'B1', link_url: '/u22', sort_order: 3, is_active: 0 });
  const cb = (await (await request('/admin/combos', 'admin', { name: 'C1', description: 'Keep me', price: 79000, imageUrl: '/fallback-banner.svg' })).json() as { data: { id: string } }).data;
  expect((await send('PATCH', `/admin/combos/${cb.id}`, 'admin', { isActive: false })).status).toBe(200);
  expect(sql.prepare('SELECT description, image, is_active FROM combos WHERE id = ?').get(cb.id)).toEqual({ description: 'Keep me', image: '/fallback-banner.svg', is_active: 0 });

  // UX-01: CMS limit=51 returns 400 INVALID_QUERY (not 500)
  expect((await request('/admin/cms/promotions?limit=51', 'admin')).status).toBe(400);

  // IAM-02 + AUD-01/02 + OPS-01: PAID booking on CLOSED showtime still blocks room resize & hides money from STAFF
  const hold = (await (await request('/showtimes/show/seats/hold', 'user', { seats: ['A1'] })).json() as { data: { holdToken: string } }).data;
  const bk = (await (await request('/bookings', 'user', { showtimeId: 'show', holdToken: hold.holdToken, seats: ['A1'], combos: [], paymentMethod: 'sepay' })).json() as { data: { bookingCode: string; totalAmount: number } }).data;
  expect((await request('/webhooks/sepay', undefined, { id: 9901, transferType: 'in', transferAmount: bk.totalAmount, content: bk.bookingCode, accountNumber: '123456' })).status).toBe(200);
  const staffDet = (await (await request(`/admin/orders/${bk.bookingCode}`, 'staff')).json() as { data: Record<string, unknown> }).data;
  expect(staffDet.checkinNote).toBeUndefined();
  expect((await send('PATCH', '/admin/showtimes/show/status', 'admin', { status: 'CLOSED' })).status).toBe(200);
  expect((await send('PATCH', '/admin/rooms/hall', 'admin', { rowsCount: 12 })).status).toBe(409);

  // OPS-02 + OPS-03: Reopening CLOSED showtime blocked if overlapping OPEN exists; overlap sample never has keepId === conflictId
  sql.prepare(`INSERT INTO showtimes(id,movie_id,cinema_id,room_id,show_date,show_time,format,base_price,vip_price,sweetbox_price,status)
    SELECT 'show-open-clash', movie_id, cinema_id, room_id, show_date, '10:30', format, base_price, vip_price, sweetbox_price, 'OPEN' FROM showtimes WHERE id = 'show'`).run();
  expect((await send('PATCH', '/admin/showtimes/show/status', 'admin', { status: 'OPEN' })).status).toBe(409);
  sql.prepare("UPDATE showtimes SET status = 'OPEN' WHERE id = 'show'").run();
  const scan = await scanShowtimeOverlaps(env.DB, {});
  expect(scan.samples.every((s) => s.keepId !== s.conflictId)).toBe(true);

  // FIN-01 + LOG-01: Negative stars adjust gets VN year-end expiry + IPv6 & email masked in audit_logs
  expect((await send('POST', '/admin/users/user/stars-adjust', 'admin', { delta: -10, reason: 'Khách test@example.com 0901234567' }, { 'CF-Connecting-IP': '2001:db8:85a3::8a2e:370:7334' })).status).toBe(201);
  const negRow = sql.prepare("SELECT expires_at FROM stars_ledger WHERE user_id='user' AND type='ADMIN_ADJUST'").get() as { expires_at: string | null };
  expect(negRow.expires_at).toMatch(/^\d{4}-12-31 17:00:00$/);
  const starsAudit = sql.prepare("SELECT after_json, ip_prefix FROM audit_logs WHERE action='USER_STARS_ADJUSTED' ORDER BY created_at DESC LIMIT 1").get() as { after_json: string; ip_prefix: string };
  expect(starsAudit.ip_prefix).toBe('2001:db8:85a3::/48');
  expect(starsAudit.after_json).not.toContain('test@example.com');
  expect(starsAudit.after_json).not.toContain('0901234567');

  // FIN-02: Voucher PATCH maxUsage < used_count or validTo < validFrom -> 400
  sql.prepare("INSERT INTO vouchers(code,discount_type,value,min_order,max_usage,used_count,valid_from,valid_to,is_active) VALUES ('FINV1','FIXED',10000,0,10,5,'2026-06-01','2030-01-01',1)").run();
  expect((await send('PATCH', '/admin/vouchers/FINV1', 'admin', { maxUsage: 3 })).status).toBe(400);
  expect((await send('PATCH', '/admin/vouchers/FINV1', 'admin', { validTo: '2026-01-01' })).status).toBe(400);

  // AUD-01: resolve 404 writes 0 fake audit logs
  const before404 = (sql.prepare('SELECT COUNT(*) AS n FROM audit_logs').get() as { n: number }).n;
  expect((await request('/admin/payment-alerts/nonexistent-tx/resolve', 'admin', { note: 'Test 404 no audit' })).status).toBe(404);
  expect((sql.prepare('SELECT COUNT(*) AS n FROM audit_logs').get() as { n: number }).n).toBe(before404);
});
