import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

export interface ErrorCollector {
  consoleErrors: string[];
  pageErrors: string[];
  serverErrors: string[];
  assertClean: () => void;
}

const EXPECTED_HTTP_CONSOLE = /Failed to load resource: the server responded with a status of (400|401|403|404|409)/;

export async function setApiTestIp(page: Page, ip: string): Promise<void> {
  await page.route('**/api/**', async (route) => {
    const headers = { ...route.request().headers(), 'cf-connecting-ip': ip };
    await route.continue({ headers });
  });
}

export function attachErrorGuards(page: Page): ErrorCollector {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!EXPECTED_HTTP_CONSOLE.test(text)) {
        consoleErrors.push(text);
      }
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    consoleErrors,
    pageErrors,
    serverErrors,
    assertClean: () => {
      const problems = [
        ...consoleErrors.map((e) => `[console.error] ${e}`),
        ...pageErrors.map((e) => `[pageerror] ${e}`),
        ...serverErrors.map((e) => `[HTTP 5xx] ${e}`),
      ];
      if (problems.length > 0) {
        throw new Error(`Unexpected runtime/server errors:\n${problems.join('\n')}`);
      }
    },
  };
}

export function readSepaySecret(): string {
  const raw = readFileSync(resolve(process.cwd(), '.dev.vars'), 'utf8');
  const match = raw.match(/^SEPAY_WEBHOOK_SECRET=(.+)$/m);
  if (!match) throw new Error('SEPAY_WEBHOOK_SECRET not found in .dev.vars');
  return match[1].trim();
}

export function promoteUserToAdmin(email: string): void {
  execFileSync(process.execPath, [resolve(process.cwd(), 'scripts/promote-admin.mjs'), email], {
    stdio: 'pipe',
  });
}

export function getVnNowDateTime(offsetMinutes = 30): { date: string; time: string } {
  const targetVn = new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetMinutes * 60 * 1000);
  const date = targetVn.toISOString().slice(0, 10);
  const hours = String(targetVn.getUTCHours()).padStart(2, '0');
  const minutes = String(targetVn.getUTCMinutes()).padStart(2, '0');
  return { date, time: `${hours}:${minutes}` };
}

export interface BookableShowtimeInfo {
  id: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
}

export async function findBookableShowtime(
  page: Page,
  skip = 0,
  requireRowI = false,
): Promise<BookableShowtimeInfo> {
  const res = await page.request.get('/api/showtimes');
  const json = (await res.json()) as { data: (BookableShowtimeInfo & { isBookable?: boolean })[] };
  const list = (json.data || []).filter((s) => s.isBookable !== false);
  if (requireRowI) {
    for (const candidate of list) {
      const seatRes = await page.request.get(`/api/showtimes/${encodeURIComponent(candidate.id)}/seats`);
      const seatJson = (await seatRes.json()) as { data?: { rows?: string[] } };
      if (seatJson.data?.rows?.includes('I')) return candidate;
    }
  }
  const picked = list[skip] ?? list[0];
  if (!picked) throw new Error('No bookable showtime found in local D1');
  return picked;
}

export async function sendSepayWebhook(params: {
  txId: number;
  bookingCode: string;
  amount: number;
  secret: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch('http://127.0.0.1:8788/api/webhooks/sepay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Apikey ${params.secret}`,
    },
    body: JSON.stringify({
      id: params.txId,
      gateway: 'VCB',
      transactionDate: new Date().toISOString(),
      accountNumber: '1029384756',
      content: `Thanh toan ${params.bookingCode}`,
      transferType: 'in',
      transferAmount: params.amount,
      referenceCode: `FT${params.txId}`,
    }),
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

export function parseVndAmount(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  return Number.parseInt(digits, 10) || 0;
}

export async function fillRegisterForm(
  page: Page,
  input: { name: string; phone: string; email: string; password?: string },
): Promise<void> {
  const password = input.password ?? 'Password123';
  await page.getByPlaceholder('Nguyễn Văn A').fill(input.name);
  await page.getByPlaceholder('Nhập Email').fill(input.email);
  await page.getByPlaceholder('0901234567').fill(input.phone);
  await page.locator('input[name="registerGender"][value="MALE"]').check();
  await page.locator('select[aria-label="Ngày sinh"]').selectOption('15');
  await page.locator('select[aria-label="Tháng sinh"]').selectOption('06');
  await page.locator('select[aria-label="Năm sinh"]').selectOption('1998');
  await page.getByPlaceholder('Tối thiểu 6 ký tự').fill(password);
  await page.getByPlaceholder('Nhập lại mật khẩu').fill(password);
  await page.getByLabel(/Tôi đồng ý với Điều khoản dịch vụ/).check();
  await page.getByRole('button', { name: 'Hoàn Tất Đăng Ký' }).click();
}
