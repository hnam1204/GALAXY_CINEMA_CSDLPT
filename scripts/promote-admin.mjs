import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const emailRaw = args.find((a) => !a.startsWith('--'));
const isRemote = args.includes('--remote');
const isLocal = args.includes('--local');
const roleArg = args.find((a) => a.startsWith('--role='))?.split('=')[1]?.toUpperCase() || 'ADMIN';

if (isRemote && isLocal) {
  console.error('Error: cannot specify both --local and --remote.');
  process.exit(1);
}
const email = (emailRaw ?? '').trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: node scripts/promote-admin.mjs <email> [--local|--remote] [--role=ADMIN|STAFF|MEMBER]');
  process.exit(1);
}
if (!['ADMIN', 'STAFF', 'MEMBER'].includes(roleArg)) {
  console.error('Error: --role must be ADMIN, STAFF, or MEMBER.');
  process.exit(1);
}

const targetFlag = isRemote ? '--remote' : '--local';
const wranglerBin = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');
const esc = (s) => s.replace(/'/g, "''");

function runD1Json(sql) {
  const raw = execFileSync(
    process.execPath,
    [wranglerBin, 'd1', 'execute', 'galaxy-cinema-db', targetFlag, '--json', '--command', sql],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed[0]?.results ?? [] : [];
}

const rows = runD1Json(
  `SELECT id, email, role, is_active FROM users WHERE lower(email) = '${esc(email)}' LIMIT 1;`,
);
const user = rows[0];
if (!user) {
  console.error(`Error: user '${email}' not found on ${targetFlag} D1.`);
  process.exit(1);
}
if (Number(user.is_active) !== 1) {
  console.error(`Error: user '${email}' is disabled (is_active = 0). Enable account before changing role.`);
  process.exit(1);
}

const updateSql = [
  `UPDATE users SET role = '${roleArg}' WHERE id = '${esc(user.id)}' AND is_active = 1;`,
  `DELETE FROM sessions WHERE user_id = '${esc(user.id)}';`,
].join(' ');

execFileSync(
  process.execPath,
  [wranglerBin, 'd1', 'execute', 'galaxy-cinema-db', targetFlag, '--command', updateSql],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);

console.log(`OK (${targetFlag}): ${email} -> role=${roleArg} (existing sessions revoked).`);
