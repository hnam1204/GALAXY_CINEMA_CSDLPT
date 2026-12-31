import { execFileSync } from 'node:child_process';

export default function cleanup() {
  execFileSync(process.execPath, ['e2e/helpers/cleanupD1.mjs'], { stdio: 'inherit' });
}
