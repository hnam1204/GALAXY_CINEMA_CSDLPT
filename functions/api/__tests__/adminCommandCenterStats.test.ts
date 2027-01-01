import { expect, it } from 'vitest';
import { getVnNowDate } from '../lib/time';
import { fixture } from './fixture';

const FINANCIAL_KEY_RE = /revenue|price|amount|discount|money|profit|subtotal|cost/i;

function collectObjectKeys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectObjectKeys(item, `${prefix}[${idx}]`));
  }
  const keys: string[] = [];
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${k}` : k;
    keys.push(path);
    keys.push(...collectObjectKeys(v, path));
  }
  return keys;
}

it('returns Cinema Command Center metrics for ADMIN and strictly strips financial fields for STAFF', async () => {
  const { request, sql } = await fixture();
  const todayVn = getVnNowDate();

  // Isolate today's showtime to 'show' so occupancy ratePercent > 0 is deterministic
  sql.prepare("UPDATE showtimes SET status = 'CANCELLED' WHERE show_date = ? AND id != 'show'").run(todayVn);
  sql.prepare("UPDATE showtimes SET show_date = ?, show_time = '23:55', status = 'OPEN' WHERE id = 'show'").run(todayVn);
  const comboRow = sql.prepare('SELECT id FROM combos WHERE is_active = 1 LIMIT 1').get() as { id: string } | undefined;
  expect(comboRow?.id).toBeTruthy();

  const holdRes = await request('/showtimes/show/seats/hold', 'user', { seats: ['A1', 'A2'] });
  expect(holdRes.status).toBe(200);
  const { holdToken } = ((await holdRes.json()) as { data: { holdToken: string } }).data;

  const bookRes = await request('/bookings', 'user', {
    showtimeId: 'show',
    holdToken,
    seats: ['A1', 'A2'],
    combos: comboRow ? [{ comboId: comboRow.id, quantity: 1 }] : [],
    paymentMethod: 'sepay',
  });
  expect(bookRes.status).toBe(201);
  const { bookingCode, totalAmount } = ((await bookRes.json()) as {
    data: { bookingCode: string; totalAmount: number };
  }).data;

  const hookRes = await request('/webhooks/sepay', undefined, {
    id: 9901, transferType: 'in', transferAmount: totalAmount, content: bookingCode, accountNumber: '123456',
  });
  expect(hookRes.status).toBe(200);

  // ADMIN receives full Command Center payload
  const adminRes = await request('/admin/stats', 'admin');
  expect(adminRes.status).toBe(200);
  const adminData = ((await adminRes.json()) as { data: Record<string, unknown> }).data;

  const catalog = adminData.catalogSummary as Record<string, number>;
  expect(catalog.showingMoviesCount).toBeGreaterThanOrEqual(1);
  expect(catalog.activeCinemasCount).toBeGreaterThanOrEqual(1);
  expect(catalog.totalRoomsCount).toBeGreaterThanOrEqual(1);
  expect(catalog.todayShowtimesCount).toBeGreaterThanOrEqual(1);
  expect(catalog.activeCombosCount).toBeGreaterThanOrEqual(1);
  expect(typeof catalog.activePublicVouchersCount).toBe('number');

  const occ = adminData.todayOccupancy as { soldSeats: number; totalCapacity: number; ratePercent: number };
  expect(occ.soldSeats).toBe(2);
  expect(occ.totalCapacity).toBeGreaterThanOrEqual(2);
  expect(occ.ratePercent).toBeGreaterThan(0);

  const split = adminData.revenueSplit7d as { ticketRevenue: number; comboRevenue: number; comboSharePercent: number };
  expect(split.ticketRevenue).toBeGreaterThan(0);
  expect(split.comboRevenue).toBeGreaterThan(0);
  expect(split.comboSharePercent).toBeGreaterThan(0);

  const topMovies = adminData.topMovies7d as { ticketsSold: number; ordersCount: number; revenue: number }[];
  expect(topMovies.length).toBeGreaterThanOrEqual(1);
  expect(topMovies[0].ticketsSold).toBe(2);
  expect(topMovies[0].ordersCount).toBe(1);
  expect(topMovies[0].revenue).toBe(totalAmount);

  const upcoming = adminData.upcomingShowtimesToday as { soldSeats: number; totalSeats: number }[];
  expect(upcoming.length).toBeGreaterThanOrEqual(1);
  expect(upcoming[0].soldSeats).toBe(2);

  // STAFF receives operational metrics ONLY — recursive scan asserts 0 financial keys
  const staffRes = await request('/admin/stats', 'staff');
  expect(staffRes.status).toBe(200);
  const staffData = ((await staffRes.json()) as { data: Record<string, unknown> }).data;
  const allStaffKeys = collectObjectKeys(staffData);
  const leakedFinancialKeys = allStaffKeys.filter((k) => FINANCIAL_KEY_RE.test(k));
  expect(leakedFinancialKeys).toEqual([]);

  const staffCatalog = staffData.catalogSummary as Record<string, unknown>;
  expect(Object.keys(staffCatalog).sort()).toEqual(['activeCinemasCount', 'todayShowtimesCount']);
  expect((staffData.todayOccupancy as { soldSeats: number }).soldSeats).toBe(2);
  expect(Array.isArray(staffData.upcomingShowtimesToday)).toBe(true);
  expect(staffData.revenueSplit7d).toBeUndefined();
  expect(staffData.topMovies7d).toBeUndefined();

  // EXPLAIN QUERY PLAN check for upcoming showtimes join
  const plan = sql.prepare(
    `EXPLAIN QUERY PLAN SELECT s.id FROM showtimes s
     INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id
     WHERE s.show_date = ? AND s.status = 'OPEN' ORDER BY s.show_time ASC LIMIT 6`,
  ).all(todayVn) as { detail: string }[];
  expect(plan.some((row) => row.detail.includes('SEARCH'))).toBe(true);
});
