import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const wrangler = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');

const cleanupSql = [
  "DELETE FROM payment_transactions WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn'));",
  "DELETE FROM booking_combos WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn'));",
  "DELETE FROM booking_seats WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn'));",
  "DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn');",
  "DELETE FROM seat_holds WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn');",
  "DELETE FROM stars_ledger WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn');",
  "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn');",
  "DELETE FROM vouchers WHERE code LIKE 'E2E%' OR owner_user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn');",
  "DELETE FROM users WHERE email LIKE 'e2e_%@galaxy.vn';",
  "DELETE FROM showtimes WHERE length(id) = 11 AND id LIKE 'st-%';",
  'DELETE FROM auth_rate_limits;',
].join(' ');

execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'galaxy-cinema-db', '--local', '--command', cleanupSql], {
  stdio: 'pipe',
});

const verifySql =
  "SELECT (SELECT COUNT(*) FROM users WHERE email LIKE 'e2e_%@galaxy.vn') AS test_users, " +
  "(SELECT COUNT(*) FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'e2e_%@galaxy.vn')) AS test_bookings, " +
  "(SELECT COUNT(*) FROM vouchers WHERE code LIKE 'E2E%') AS test_vouchers, " +
  "(SELECT COUNT(*) FROM showtimes WHERE length(id) = 11 AND id LIKE 'st-%') AS test_showtimes, " +
  '(SELECT COUNT(*) FROM auth_rate_limits) AS rate_limits;';

const out = execFileSync(
  process.execPath,
  [wrangler, 'd1', 'execute', 'galaxy-cinema-db', '--local', '--command', verifySql],
  { encoding: 'utf8' },
);
console.log(out);
