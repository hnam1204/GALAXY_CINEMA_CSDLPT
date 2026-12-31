import { expect, type Page } from '@playwright/test';
import { fillRegisterForm, setupUser } from './testUtils';
import { postHeaders } from './target';

export async function verifyRedeem(page: Page, page2: Page, showtimeId: string) {
  const email2 = `e2e_redeem_${Date.now()}@galaxy.vn`;
  await page2.goto('/');
  await page2.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page2.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page2, { name: 'TrầnMinh', phone: '0904445556', email: email2 });
  await page2.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await page2.goto('/tai-khoan?tab=rewards');
  await expect(page2.getByRole('heading', { name: 'Trần Minh' })).toBeVisible();
  await page2.getByRole('button', { name: 'Đổi ngay' }).first().click();
  await expect(page2.locator('[role="alertdialog"]')).toContainText('Đổi 20 Stars');
  await page2.getByRole('button', { name: 'Xác nhận đổi điểm' }).click();
  const successModal = page2.locator('[role="dialog"]');
  await expect(successModal).toContainText('Đổi E-Voucher thành công!');
  const modalText = (await successModal.textContent()) || '';
  const starCode = modalText.match(/STAR-[A-Z0-9]{6}/)?.[0] || '';
  expect(starCode).toMatch(/^STAR-[A-Z0-9]{6}$/);
  await successModal.getByRole('button', { name: 'Đóng', exact: true }).last().click();
  await expect(page2.getByText('Kho E-Voucher đã đổi của bạn (1)')).toBeVisible();
  await expect(page2.getByText(starCode).first()).toBeVisible();

  // Other user (page1) trying to use user2's personal STAR voucher -> 403 VOUCHER_NOT_OWNED
  const otherQuote = await page.request.post('/api/bookings/quote', {
    headers: postHeaders,
    data: { showtimeId, seats: ['D1', 'D2'], combos: [], voucherCode: starCode },
  });
  expect(otherQuote.status()).toBe(403);
  const otherJson = (await otherQuote.json()) as { error?: { code?: string } };
  expect(otherJson.error?.code).toBe('VOUCHER_NOT_OWNED');

  // Concurrency check: grant 30 Stars to user2 -> 2 parallel 20-star redeems -> 1x201 + 1x400
  setupUser('stars', email2);
  const [r1, r2] = await Promise.all([
    page2.request.post('/api/member/stars/redeem', { headers: postHeaders, data: { stars: 20 } }),
    page2.request.post('/api/member/stars/redeem', { headers: postHeaders, data: { stars: 20 } }),
  ]);
  const statuses = [r1.status(), r2.status()].sort((a, b) => a - b);
  expect(statuses).toEqual([201, 400]);
}
