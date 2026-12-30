import { expect, test } from '@playwright/test';
import { attachErrorGuards, findBookableShowtime, parseVndAmount, setApiTestIp } from './helpers/testUtils';

test('03 - Combo, disabled wallets, VietQR F5 recovery & cancel release', async ({ page }) => {
  await setApiTestIp(page, '10.0.0.3');
  const errors = attachErrorGuards(page);
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const st = await findBookableShowtime(page, 1);

  // Register first via Header
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await page.getByPlaceholder('Nguyễn Văn A').fill('E2E Checkout User');
  await page.getByPlaceholder('0901234567').fill('0902223334');
  await page.getByPlaceholder('Nhập Email').fill(email);
  await page.getByPlaceholder('Tối thiểu 6 ký tự').fill('Password123');
  await page.getByPlaceholder('Nhập lại mật khẩu').fill('Password123');
  await page.getByRole('button', { name: 'Hoàn Tất Đăng Ký' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  // QuickBooking to Step 2
  await page.locator('select[aria-label="Chọn Phim"]').selectOption(st.movieSlug);
  await page.locator('select[aria-label="Chọn Rạp"]').selectOption(st.cinemaId);
  await page.locator('select[aria-label="Chọn Ngày"]').selectOption(st.date);
  await page.locator('select[aria-label="Chọn Suất"]').selectOption(st.time);
  await page.getByRole('button', { name: 'Mua vé nhanh' }).click();
  await expect(page.getByText('Màn hình')).toBeVisible();

  // Select 2 seats in row B (row 1: B1, B2)
  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(1).locator('button').nth(0).click();
  await seatRows.nth(1).locator('button').nth(1).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // Step 3: Add 1 combo
  await expect(page.getByText('Chọn Combo Bắp Nước')).toBeVisible();
  await page.locator('button[aria-label="Tăng"]').first().click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // Step 4: Verify non-SePay wallets disabled & SePay selected
  const radios = page.locator('input[name="paymentMethod"]');
  await expect(radios.nth(0)).toBeChecked();
  await expect(radios.nth(0)).toBeEnabled();
  for (let i = 1; i <= 4; i += 1) {
    await expect(radios.nth(i)).toBeDisabled();
  }
  await expect(page.getByText('Sắp ra mắt').first()).toBeVisible();

  // Apply GALAXY20 + 20 Stars
  await page.getByPlaceholder('Nhập mã giảm giá').fill('GALAXY20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText(/Áp dụng thành công mã GALAXY20/)).toBeVisible();
  await page.getByLabel(/Dùng 20 Stars/).click();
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

  // F5 Reload recovery check
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`code=${bookingCode}`));
  await expect(page.locator('img[alt="VietQR SePay"]')).toBeVisible();
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();

  // Cancel booking & verify B1, B2 are immediately free again
  await page.getByRole('button', { name: 'Hủy đơn & Chọn lại' }).click();
  await expect(page.getByText('Màn hình')).toBeVisible();
  const seatRowsAfter = page.locator('div[class*="min-w-[480px]"] > div');
  await expect(seatRowsAfter.nth(1).locator('button').nth(0)).toBeEnabled();
  await expect(seatRowsAfter.nth(1).locator('button').nth(1)).toBeEnabled();

  errors.assertClean();
});
