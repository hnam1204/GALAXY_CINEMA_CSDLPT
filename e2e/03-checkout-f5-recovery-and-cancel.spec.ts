import { expect, test } from '@playwright/test';
import {
  attachErrorGuards,
  fillRegisterForm,
  findBookableShowtime,
  parseVndAmount,
  setApiTestIp,
} from './helpers/testUtils';

test('03 - Combo, single bank transfer, VietQR F5 recovery & cancel release', async ({ page }) => {
  await setApiTestIp(page, '10.0.0.3');
  const errors = attachErrorGuards(page);
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const st = await findBookableShowtime(page, 1);

  // Register first via Header
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Checkout User', phone: '0902223334', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  // QuickBooking to Step 2
  await page.locator('select[aria-label="Chọn Phim"]').selectOption(st.movieSlug);
  await page.locator('select[aria-label="Chọn Rạp"]').selectOption(st.cinemaId);
  await page.locator('select[aria-label="Chọn Ngày"]').selectOption(st.date);
  await page.locator('select[aria-label="Chọn Suất"]').selectOption(st.time);
  await page.getByRole('button', { name: 'Mua vé nhanh' }).click();
  await expect(page.getByText('Màn hình')).toBeVisible();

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
  await page.getByRole('button', { name: 'Áp dụng' }).click();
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

  // Cancel booking & verify B1, B2 are immediately free again
  let cancelRequests = 0;
  await page.route('**/api/bookings/**', async (route) => {
    if (!route.request().url().endsWith('/cancel')) {
      await route.continue();
      return;
    }
    cancelRequests += 1;
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue({ headers: { ...route.request().headers(), 'cf-connecting-ip': '10.0.0.3' } });
  });
  await page.getByRole('button', { name: 'Hủy đơn & Chọn lại' }).click();
  const confirmModal = page.locator('[role="alertdialog"]');
  await expect(confirmModal).toBeVisible();
  await expect(confirmModal).toContainText(/Tuyệt đối không hủy nếu bạn đã chuyển khoản/);
  await expect(confirmModal).toHaveAttribute('aria-labelledby', /.+/);
  expect(await confirmModal.evaluate((el) => getComputedStyle(el).zIndex)).toBe('80');

  const confirmCancelBtn = confirmModal.getByRole('button', { name: 'Xác nhận hủy' });
  await confirmCancelBtn.evaluate((element) => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await expect(page.getByText('Màn hình')).toBeVisible();
  await expect(page.getByTestId('feedback-toast').first()).toContainText(/Đã hủy đơn chờ thanh toán/);
  expect(cancelRequests).toBe(1);
  // Cart & total must reset cleanly to 0 đ after cancel
  await expect(page.getByText('Đã chọn: 0/8')).toBeVisible();
  expect(parseVndAmount((await page.locator('aside .text-lg').textContent()) || '')).toBe(0);
  const seatRowsAfter = page.locator('div[class*="min-w-[480px]"] > div');
  await expect(seatRowsAfter.nth(1).locator('button').nth(0)).toBeEnabled();
  await expect(seatRowsAfter.nth(1).locator('button').nth(1)).toBeEnabled();

  // Cancelled ticket in /tai-khoan shows "Đã nhả ghế" instead of blank "Ghế:"
  await page.goto('/tai-khoan?tab=tickets');
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.getByText('Đã nhả ghế').first()).toBeVisible();

  errors.assertClean();
});
