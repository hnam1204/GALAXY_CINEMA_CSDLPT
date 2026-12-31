import { execute } from './localD1.mjs';

// All operations target the dedicated E2E persistence directory, never the developer database.
const users = "SELECT id FROM users WHERE email GLOB 'e2e_*@galaxy.vn'";
const bookings = `SELECT id FROM bookings WHERE user_id IN (${users})`;
const rooms = "SELECT id FROM rooms WHERE id IN ('e2e-checkin','e2e-hcm','e2e-hanoi')";
const movies = "SELECT id FROM movies WHERE slug GLOB 'e2e-movie-*'";
const scopes = [
  ['payment_transactions', `booking_id IN (${bookings})`],
  ['webhook_logs', '1 = 1'],
  ['audit_logs', `actor_user_id IN (${users}) OR 1 = 1`],
  ['booking_combos', `booking_id IN (${bookings})`],
  ['booking_seats', `booking_id IN (${bookings})`],
  ['bookings', `user_id IN (${users})`],
  ['seat_holds', `user_id IN (${users})`],
  ['stars_ledger', `user_id IN (${users})`],
  ['sessions', `user_id IN (${users})`],
  ['vouchers', `code GLOB 'E2E[0-9][0-9][0-9][0-9][0-9]' OR owner_user_id IN (${users})`],
  ['combos', "name GLOB 'E2E Combo*'"],
  ['promotions', "slug GLOB 'e2e-promo-*'"],
  ['articles', "slug GLOB 'e2e-art-*'"],
  ['banners', "title GLOB 'E2E Banner*'"],
  ['auth_rate_limits', `rate_key IN ('register:local-client','login:local-client','login:acct:nonexistent_guest@galaxy.vn',
    'login:acct:short@test.vn') OR rate_key GLOB 'login:acct:e2e_*@galaxy.vn' OR substr(rate_key, instr(rate_key, ':') + 1) IN (${users})`],
  ['users', `id IN (${users})`],
  ['showtimes', `room_id IN (${rooms}) OR movie_id IN (${movies})`],
  ['rooms', `id IN (${rooms})`],
  ['movies', "slug GLOB 'e2e-movie-*'"],
];
const remove = scopes.map(([table, condition]) => `DELETE FROM ${table} WHERE ${condition}`);
const counters = scopes.map(([table, condition]) => {
  const key = table === 'auth_rate_limits' ? 'rate_limits' : `test_${table}`;
  // Real seed rows exist in these tables; count only test rows there, and every row elsewhere.
  const where = ['rooms', 'showtimes', 'vouchers', 'movies', 'combos', 'promotions', 'articles', 'banners'].includes(table)
    ? ` WHERE ${condition}` : '';
  return `(SELECT COUNT(*) FROM ${table}${where}) AS ${key}`;
});
const [counts] = execute([
  ...remove,
  "UPDATE vouchers SET used_count = 0 WHERE code = 'GALAXY20'",
  `SELECT ${counters.join(', ')}`,
].join('; '));
console.log('D1 local .wrangler/e2e', JSON.stringify(counts));
if (Object.values(counts).some((value) => value !== 0)) throw new Error('D1 E2E cleanup incomplete');
