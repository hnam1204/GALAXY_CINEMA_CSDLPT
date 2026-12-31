import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const wrangler = resolve('node_modules/wrangler/bin/wrangler.js');
const target = ['galaxy-cinema-db', '--local', '--persist-to', '.wrangler/e2e'];

function invoke(...args) {
  return execFileSync(process.execPath, [wrangler, 'd1', ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
}

export function migrate() {
  invoke('migrations', 'apply', ...target);
}

export function execute(sql) {
  const output = invoke('execute', ...target, '--json', '--command', sql);
  const statements = JSON.parse(output);
  if (!statements.length || statements.some((statement) => !statement.success)) {
    throw new Error('Local E2E D1 operation failed');
  }
  return statements.at(-1).results;
}
