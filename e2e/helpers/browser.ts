import { expect, test as base, type BrowserContextOptions, type Page } from '@playwright/test';
import { origin } from './target';

// Each negative assertion requires one real response. Other pages and repeated errors still fail.
const pending = new WeakMap<Page, Set<string>>();

export async function expectRejection(
  page: Page, method: 'GET' | 'POST', path: string, status: number, act: () => Promise<unknown>,
) {
  const expected = pending.get(page);
  if (!expected) throw new Error('Missing browser guard');
  const key = status + ' ' + path;
  expected.add(key);
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url() === origin + path && r.request().method() === method),
    act(),
  ]);
  expect(response.status(), method + ' ' + path).toBe(status);
}

async function observe(page: Page) {
  const expected = new Set<string>();
  pending.set(page, expected);
  const counts = { rawErrors: 0, consoleErrors: 0, expectedHttpConsole: 0, pageErrors: 0, http5xx: 0 };
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    counts.rawErrors++;
    const status = /^Failed to load resource: the server responded with a status of (4\d\d)\b/.exec(msg.text())?.[1];
    const url = msg.location().url;
    if (status && url.startsWith(origin + '/') && expected.delete(status + ' ' + new URL(url).pathname)) {
      counts.expectedHttpConsole++;
    } else {
      counts.consoleErrors++;
    }
  });
  page.on('pageerror', () => counts.pageErrors++);
  page.on('response', (response) => { if (response.status() >= 500) counts.http5xx++; });
  // Exercise real Worker, D1 and local assets. Never send checkout data to third-party servers.
  await page.route((url) => url.origin !== origin && /^https?:$/.test(url.protocol), (route) => {
    switch (route.request().resourceType()) {
      case 'image': return route.fulfill({ path: 'public/fallback-poster.svg', contentType: 'image/svg+xml' });
      case 'stylesheet': return route.fulfill({ body: '', contentType: 'text/css' });
      case 'document': return route.fulfill({ body: '<!doctype html>', contentType: 'text/html' });
      default: return route.fulfill({ status: 204 });
    }
  });
  return () => {
    console.log('Browser guard', JSON.stringify(counts));
    if (counts.consoleErrors || counts.pageErrors || counts.http5xx) throw new Error('Unexpected browser errors');
  };
}

export const test = base.extend({
  page: async ({ page }, use) => {
    const verify = await observe(page);
    try { await use(page); } finally { verify(); }
  },
});

export async function withGuest(page: Page, run: (guest: Page) => Promise<void>, options?: BrowserContextOptions) {
  const context = await page.context().browser()!.newContext({ ...options, baseURL: origin, serviceWorkers: 'block' });
  try {
    const guest = await context.newPage();
    const verify = await observe(guest);
    try { await run(guest); } finally { verify(); }
  } finally {
    await context.close();
  }
}
