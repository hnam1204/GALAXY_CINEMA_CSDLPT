import { expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function readSepaySecret(): string {
  const raw = readFileSync(resolve(process.cwd(), '.dev.vars'), 'utf8');
  const match = raw.match(/^SEPAY_WEBHOOK_SECRET=(.+)$/m);
  if (!match) throw new Error('SEPAY_WEBHOOK_SECRET not found in .dev.vars');
  return match[1].trim();
}

export const DEFAULT_PASSWORD = 'Password123';

export function setupUser(action: 'admin' | 'staff' | 'member' | 'stars' | 'clear-limits', email: string): void {
  execFileSync(process.execPath, ['e2e/helpers/testUsers.mjs', action, email], { stdio: 'pipe' });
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
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/api/auth/register') && res.request().method() === 'POST'),
    page.getByRole('button', { name: 'Hoàn Tất Đăng Ký' }).click(),
  ]);
  expect(response.status(), 'POST /api/auth/register').toBe(201);
}
