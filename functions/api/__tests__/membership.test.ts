import { expect, it, vi } from 'vitest';
import { fixture } from './fixture';
import { redeemStarsForVoucher } from '../repositories/starsRedeemRepository';
import { sweepExpiredRecords } from '../repositories/seatHoldCleanupRepository';
import { hashPassword, sha256Hex } from '../lib/crypto';
import { getCurrentVnYearEndUtc, getVnYearRangeUtc } from '../lib/loyaltyPolicy';
import { computeVoucherDiscount } from '../lib/voucherPricing';
import { getUserStarsBalance } from '../repositories/userStarsRepository';

it('A7 debits 20 points once, issues one personal voucher and guards quote and checkout', async () => {
  const { sql, db, request } = await fixture();
  const batch = vi.spyOn(db, 'batch');
  const result = await redeemStarsForVoucher(db, 'user', 20);
  expect(batch).toHaveBeenCalledTimes(1);
  expect(result).toMatchObject({ remainingStars: 80, discountValue: 20000 });
  const voucher = sql.prepare('SELECT owner_user_id FROM vouchers WHERE code=?').get(result.voucherCode);
  expect(voucher?.owner_user_id).toBe('user');
  sql.prepare("INSERT INTO users(id, email, name, password_hash, role) VALUES ('member2', 'member2@example.test', 'Member 2', 'fixture', 'MEMBER')").run();
  sql.prepare("INSERT INTO sessions(id, user_id, token_hash, expires_at) VALUES ('member2', 'member2', ?, datetime('now','+1 day'))").run(await sha256Hex('member2'));
  const input = { showtimeId: 'show', seats: ['A1'], holdToken: 'valid-token', voucherCode: result.voucherCode };
  for (const path of ['/bookings/quote', '/bookings']) {
    const denied = await request(path, 'member2', input);
    expect(denied.status).toBe(403);
    expect(await denied.json()).toMatchObject({ error: { code: 'VOUCHER_NOT_OWNED' } });
  }
});

it('A7 rolls back the debit when issuing a voucher fails', async () => {
  const { sql, db } = await fixture();
  sql.exec("CREATE TRIGGER stop_issue BEFORE INSERT ON vouchers BEGIN SELECT RAISE(ABORT,'issue failed'); END");
  await expect(redeemStarsForVoucher(db, 'user', 20)).rejects.toThrow('issue failed');
  expect(await getUserStarsBalance(db, 'user')).toBe(100);
  expect(sql.prepare('SELECT COUNT(*) n FROM stars_ledger').get()?.n).toBe(1);
});

it('B1 serves 105 tickets with <=50 bindings, stable tie ordering and validated pagination', async () => {
  const { sql, request } = await fixture();
  sql.exec(`WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<105)
    INSERT INTO bookings(id, booking_code, user_id, showtime_id, subtotal, total_amount, payment_method, status)
    SELECT i, 'code'||i, 'user', 'show', 10000, 10000, 'sepay', 'CANCELLED' FROM seq`);
  const list = (query: string) => request('/member/tickets' + query, 'user');
  expect(await (await list('')).json()).toMatchObject({ meta: { page: 1, limit: 30, total: 105 } });
  const ids = new Set<string>();
  for (const page of [1, 2, 3]) {
    const response = await list('?limit=150&page=' + page);
    expect(response.status).toBe(200);
    const { data, meta } = await response.json() as { data: { id: string }[]; meta: unknown };
    expect(meta).toEqual({ page, limit: 50, total: 105 });
    expect(data).toHaveLength(page === 3 ? 5 : 50);
    for (const ticket of data) ids.add(ticket.id);
  }
  expect(ids.size).toBe(105);
  expect((await list('?page=0')).status).toBe(400);
});

it('B1 sweeps multiple bounded batches, preserving snapshots, valid rows and active sessions', async () => {
  const { sql, db } = await fixture();
  sql.exec(`WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<205)
    INSERT INTO auth_rate_limits SELECT 'key'||i, 1, '2000-01-01' FROM seq;
    INSERT INTO sessions VALUES ('old','user','old','2000-01-01','1999-01-01');
    INSERT INTO seat_holds VALUES ('old','show','A1','old','user','2000-01-01','1999-01-01');
    INSERT INTO bookings(id, booking_code, user_id, showtime_id, subtotal, total_amount, payment_method, status,expires_at)
      VALUES ('b','code','user','show',10000,10000,'sepay','PENDING','2000-01-01');
    INSERT INTO booking_seats VALUES ('s','b','show','A2','standard',10000);`);
  await sweepExpiredRecords(db);
  expect(sql.prepare('SELECT status,seat_snapshot FROM bookings').get()).toEqual({ status: 'EXPIRED', seat_snapshot: '["A2"]' });
  for (const table of ['seat_holds', 'booking_seats', 'auth_rate_limits']) {
    expect(sql.prepare('SELECT count(*) n FROM ' + table).get()?.n).toBe(0);
  }
  expect(sql.prepare('SELECT count(*) n FROM sessions').get()?.n).toBe(3);
});

it('B2 Vietnamese annual Stars and whole-day vouchers end exactly at 17:00 UTC', async () => {
  const { sql, db } = await fixture();
  const last = new Date('2026-12-31T16:59:59Z');
  const end = getCurrentVnYearEndUtc(last);
  expect(end).toBe(getVnYearRangeUtc(new Date('2026-12-31T17:00:00Z')).startUtc);
  sql.prepare('UPDATE stars_ledger SET expires_at = ?').run(end);
  let now = '2026-12-31 16:59:59';
  sql.function('datetime', (_value) => now);
  expect(await getUserStarsBalance(db, 'user')).toBe(100);
  now = '2026-12-31 17:00:00';
  expect(await getUserStarsBalance(db, 'user')).toBe(0);
  const voucher = { code: 'V', is_active: 1, discount_type: 'FIXED' as const, max_usage: 0,
    value: 1000, min_order: 0, used_count: 0, valid_from: '2026-12-31', valid_to: '2026-12-31' };
  const at = (date: string) => computeVoucherDiscount(voucher, 10000, Date.parse(date));
  expect(at('2026-12-31T23:30:00+07:00')).toBe(1000);
  expect(() => at('2027-01-01T00:00:00+07:00')).toThrow(/hết hạn/);
});

it('B3 password change keeps just the current session and requires an allowed origin', async () => {
  const { sql, request } = await fixture();
  const next = crypto.randomUUID();
  const body = { currentPassword: crypto.randomUUID(), newPassword: next, confirmPassword: next };
  sql.prepare("UPDATE users SET password_hash=? WHERE id='user'").run(await hashPassword(body.currentPassword));
  sql.exec("INSERT INTO sessions VALUES ('other','user','other','2099-01-01','2026-01-01')");
  const path = '/member/change-password';
  expect((await request(path, 'user', body, { Origin: '' })).status).toBe(403);
  expect((await request(path, 'user', body)).status).toBe(200);
  expect(sql.prepare("SELECT id FROM sessions WHERE user_id='user'").all()).toEqual([{ id: 'user' }]);
});
