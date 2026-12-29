import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith('--'));
const isRemote = args.includes('--remote');
const roleArg = args.find((a) => a.startsWith('--role='))?.split('=')[1] || 'ADMIN';

if (!email || !email.includes('@')) {
  console.error('Usage: node scripts/promote-admin.mjs <email> [--remote] [--role=ADMIN|STAFF]');
  process.exit(1);
}

if (roleArg !== 'ADMIN' && roleArg !== 'STAFF' && roleArg !== 'MEMBER') {
  console.error('Role must be ADMIN, STAFF, or MEMBER');
  process.exit(1);
}

const escapedEmail = email.replace(/'/g, "''").toLowerCase();
const sql = `UPDATE users SET role = '${roleArg}' WHERE lower(email) = '${escapedEmail}';`;
const targetFlag = isRemote ? '--remote' : '--local';

console.log(`Promoting ${email} to ${roleArg} (${targetFlag})...`);
const wranglerBin = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');
execFileSync(
  process.execPath,
  [wranglerBin, 'd1', 'execute', 'galaxy-cinema-db', targetFlag, '--command', sql],
  { stdio: 'inherit' },
);
