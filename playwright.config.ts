import { defineConfig, devices } from '@playwright/test';
import { origin } from './e2e/helpers/target';

export default defineConfig({
  testDir: './e2e',
  globalTeardown: './e2e/helpers/teardown.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: origin,
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && node e2e/helpers/setupD1.mjs && ' +
      `wrangler dev --local --persist-to .wrangler/e2e --ip 127.0.0.1 --port ${new URL(origin).port}`,
    url: `${origin}/api/health`,
    reuseExistingServer: false,
    env: { WRANGLER_SEND_METRICS: 'false' },
    timeout: 180_000,
  },
});
