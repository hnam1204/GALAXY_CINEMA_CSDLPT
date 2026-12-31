import { expect } from '@playwright/test';
import { expectRejection, test } from './helpers/browser';
import { fillRegisterForm, parseVndAmount } from './helpers/testUtils';
import { findBookableShowtime, quickBook } from './helpers/showtimeUtils';
import { verifyCancellation } from './helpers/cancellation';

test('03 - Combo, single bank transfer, VietQR F5 recovery & cancel release', async ({ page }) => {
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const st = await findBookableShowtime(page, 1);

  // Register first via Header
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Checkout User', phone: '0902223334', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  await quickBook(page, st);

  // P3: Select D5 then D4 -> natural seat sort must render "D4, D5" (not "D5, D4")
  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(3).locator('button').nth(4).click();
  await seatRows.nth(3).locator('button').nth(3).click();
  await expect(page.locator('aside')).toContainText('D4, D5');
  await seatRows.nth(3).locator('button').nth(3).click();
  await seatRows.nth(3).locator('button').nth(4).click();

  // Select 2 seats in row B (row 1: B1, B2)
  await seatRows.nth(1).locator('button').nth(0).click();
  await seatRows.nth(1).locator('button').nth(1).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // Step 3: Add 1 combo
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();
  await page.locator('button[aria-label="Tăng"]').first().click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // Step 4: Verify only bank transfer payment method is shown and selected
  const radios = page.locator('input[name="paymentMethod"]');
  await expect(radios).toHaveCount(1);
  await expect(radios.nth(0)).toBeChecked();
  await expect(radios.nth(0)).toBeEnabled();
  await expect(page.getByText('Chuyển Khoản Ngân Hàng')).toBeVisible();

  // P1-2: Apply GALAXY20 -> replace with invalid SAI123 -> total must immediately revert
  const totalBase = parseVndAmount((await page.locator('aside .text-lg').textContent()) || '');
  await page.getByPlaceholder('Nhập mã giảm giá').fill('GALAXY20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText(/Áp dụng thành công mã GALAXY20/)).toBeVisible();
  expect(parseVndAmount((await page.locator('aside .text-lg').textContent()) || '')).toBe(totalBase - 20_000);

  await page.getByPlaceholder('Nhập mã giảm giá').fill('SAI123');
  await expectRejection(page, 'POST', '/api/bookings/quote', 400, () =>
    page.getByRole('button', { name: 'Áp dụng' }).click());
  await expect(page.locator('aside .text-lg')).toHaveText(new RegExp(totalBase.toLocaleString('vi-VN').replace(/\./g, '\\.')));

  // Re-apply GALAXY20 + 20 Stars
  await page.getByPlaceholder('Nhập mã giảm giá').fill('GALAXY20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText(/Áp dụng thành công mã GALAXY20/)).toBeVisible();
  await page.getByRole('button', { name: '20 Stars', exact: true }).click();
  await expect(page.getByText(/Stars giảm 20\.000 đ/)).toBeVisible();

  const totalBeforePay = parseVndAmount((await page.locator('aside .text-lg').textContent()) || '');
  expect(totalBeforePay).toBeGreaterThanOrEqual(10_000);

  // Create VietQR booking
  await page.getByRole('button', { name: 'Thanh toán VietQR' }).click();
  await expect(page).toHaveURL(/\/booking\?code=GLX[A-Z0-9]{6}/);
  const bookingCode = new URL(page.url()).searchParams.get('code') || '';
  expect(bookingCode).toMatch(/^GLX[A-Z0-9]{6}$/);

  const qrImg = page.locator('img[alt="VietQR SePay"]');
  await expect(qrImg).toBeVisible();
  await expect(qrImg).toHaveAttribute('src', /qr\.sepay\.vn/);
  await expect(page.getByText(bookingCode).first()).toBeVisible();

  // F5 Reload recovery check: full OrderSummary (seats, combo, voucher, stars, total) must survive F5
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`code=${bookingCode}`));
  await expect(page.locator('img[alt="VietQR SePay"]')).toBeVisible();
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await expect(page.locator('aside')).toContainText('B1, B2');
  await expect(page.locator('aside')).toContainText('1x ');
  await expect(page.locator('aside')).toContainText('Voucher 20.000 đ');
  await expect(page.locator('aside')).toContainText('Stars 20.000 đ');
  expect(parseVndAmount((await page.locator('aside .text-lg').textContent()) || '')).toBe(totalBeforePay);

  await verifyCancellation(page, bookingCode);
});
