import { execute } from './localD1.mjs';

const [, , action, email] = process.argv;
if (!/^e2e_(admin|redeem|buyer)_\d+@galaxy\.vn$/.test(email)) throw new Error('Expected a synthetic account');

if (action === 'admin') {
  execute(`UPDATE users SET role = 'ADMIN' WHERE email = '${email}'`);
} else if (action === 'staff') {
  execute(`UPDATE users SET role = 'STAFF' WHERE email = '${email}'`);
} else if (action === 'member') {
  execute(`UPDATE users SET role = 'MEMBER' WHERE email = '${email}'`);
} else if (action === 'stars') {
  execute(`INSERT INTO stars_ledger (id, user_id, delta, type, idempotency_key)
    SELECT 'e2e-race-' || hex(randomblob(4)), id, 30, 'EARN', 'e2e-race-' || id FROM users WHERE email = '${email}'`);
} else if (action === 'clear-limits') {
  execute('DELETE FROM auth_rate_limits');
} else {
  throw new Error('Unexpected fixture action');
}
