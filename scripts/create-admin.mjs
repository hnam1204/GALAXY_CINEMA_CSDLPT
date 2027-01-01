import { execFileSync } from 'node:child_process';
import { pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export function validateAdminPassword(password) {
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return 'Mật khẩu phải có từ 6 đến 128 ký tự.';
  }
  return null;
}

export function hashPasswordForD1(password) {
  const err = validateAdminPassword(password);
  if (err) throw new Error(err);
  const salt = randomBytes(SALT_BYTES);
  const derived = pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_BYTES, 'sha256');
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function parseFlagValue(args, flag) {
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : '';
}

async function readHiddenPassword() {
  if (process.env.ADMIN_INIT_PASSWORD !== undefined) {
    return process.env.ADMIN_INIT_PASSWORD;
  }
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
  }
  return new Promise((resolvePw) => {
    process.stdout.write('Enter password (hidden): ');
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (ch) => {
      if (ch === '\r' || ch === '\n') {
        stdin.setRawMode(false); stdin.pause(); stdin.removeListener('data', onData);
        process.stdout.write('\n'); resolvePw(value);
      } else if (ch === '\u0003') {
        stdin.setRawMode(false); process.exit(130);
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => a === '--password' || a.startsWith('--password='))) {
    console.error('Security Error: never pass password via CLI arguments. Use hidden stdin or ADMIN_INIT_PASSWORD env var.');
    process.exit(1);
  }
  const isRemote = args.includes('--remote');
  const isLocal = args.includes('--local');
  if (isRemote && isLocal) {
    console.error('Error: cannot specify both --local and --remote.');
    process.exit(1);
  }
  const email = parseFlagValue(args, '--email').trim().toLowerCase();
  const name = parseFlagValue(args, '--name').trim();
  const role = (parseFlagValue(args, '--role') || 'ADMIN').trim().toUpperCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2 || name.length > 80) {
    console.error('Usage: node scripts/create-admin.mjs --email <email> --name "<tên>" [--role ADMIN|STAFF] [--local|--remote]');
    process.exit(1);
  }
  if (role !== 'ADMIN' && role !== 'STAFF') {
    console.error('Error: --role must be ADMIN or STAFF.');
    process.exit(1);
  }

  const password = await readHiddenPassword();
  const pwErr = validateAdminPassword(password);
  if (pwErr) { console.error(`Error: ${pwErr}`); process.exit(1); }

  const targetFlag = isRemote ? '--remote' : '--local';
  const wranglerBin = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');
  const esc = (s) => s.replace(/'/g, "''");

  const checkRaw = execFileSync(
    process.execPath,
    [wranglerBin, 'd1', 'execute', 'galaxy-cinema-db', targetFlag, '--json', '--command', `SELECT id FROM users WHERE lower(email) = '${esc(email)}' LIMIT 1;`],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const existing = (JSON.parse(checkRaw)[0]?.results ?? [])[0];
  if (existing) {
    console.error(`Error: email '${email}' already exists on ${targetFlag} D1.`);
    process.exit(1);
  }

  const userId = randomUUID();
  const hash = hashPasswordForD1(password);
  const sql = `INSERT INTO users (id, email, phone, name, password_hash, role, tier, is_active) VALUES ('${userId}', '${esc(email)}', '', '${esc(name)}', '${hash}', '${role}', 'Star', 1);`;
  execFileSync(
    process.execPath,
    [wranglerBin, 'd1', 'execute', 'galaxy-cinema-db', targetFlag, '--command', sql],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  console.log(`OK (${targetFlag}): created ${role} account '${email}' (id=${userId}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err instanceof Error ? err.message : String(err)); process.exit(1); });
}
