import { expect } from '@playwright/test';
import { expectRejection, test } from './helpers/browser';
import { verifyGeolocation } from './helpers/geolocation';
import { fillRegisterForm, parseVndAmount } from './helpers/testUtils';
import { findBookableShowtime, quickBook } from './helpers/showtimeUtils';

test('02 - Guest QuickBooking, orphan seat, sweetbox pair & auth gate preservation', async ({ page }) => {
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const st = await findBookableShowtime(page, 0);
  await page.goto('/');
  await quickBook(page, st);

  // 1. Orphan seat check: clicking col 2 of row A (row 0, leaving A1 empty)
  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(0).locator('button').nth(1).click();
  await expect(page.getByText(/ghế lẻ/i)).toBeVisible();

  // 2. Sweetbox pair check: choose the first enabled adjacent pair in row I.
  const sweetboxLegend = await page.getByText(/Sweetbox \(\d+k\)/).textContent();
  const expectedSweetboxK = Number.parseInt(sweetboxLegend?.match(/(\d+)k/)?.[1] || '190', 10);
  let sweetboxRow = seatRows.nth(8);
  for (let index = 0; index < await seatRows.count(); index += 1) {
    const candidate = seatRows.nth(index);
    if ((await candidate.locator('span').first().textContent())?.trim() === 'I') {
      sweetboxRow = candidate;
      break;
    }
  }
  const sweetboxButtons = sweetboxRow.locator('button');
  let sweetboxStart = -1;
  for (let index = 0; index < (await sweetboxButtons.count()) - 1; index += 1) {
    if (await sweetboxButtons.nth(index).isEnabled() && await sweetboxButtons.nth(index + 1).isEnabled()) {
      sweetboxStart = index;
      break;
    }
  }
  expect(sweetboxStart).toBeGreaterThanOrEqual(0);
  await sweetboxButtons.nth(sweetboxStart).click();
  await expect(page.getByText('Đã chọn: 2/8')).toBeVisible();
  await expect(page.locator('aside').getByText(/I\d+, I\d+/)).toBeVisible();

  const totalText = await page.locator('aside .text-lg').textContent();
  expect(parseVndAmount(totalText || '')).toBe(expectedSweetboxK * 1000);

  // 3. Guest clicking Tiếp tục opens AuthModal -> wrong password must NOT open SESSION_EXPIRED dialog
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText('Đăng Nhập Tài Khoản')).toBeVisible();
  await page.locator('[role="dialog"] input[type="email"]').fill('nonexistent_guest@galaxy.vn');
  await page.locator('[role="dialog"] input[type="password"]').fill('WrongPassword123');
  await expectRejection(page, 'POST', '/api/auth/login', 401, () =>
    page.locator('[role="dialog"] button[type="submit"]').click());
  await expect(page.locator('[role="dialog"] .text-red-600')).toContainText(/Email hoặc mật khẩu không chính xác/);
  await expect(page.locator('[role="alertdialog"]')).toHaveCount(0);

  // 4. Switch to Register tab, complete 8-field registration -> auto-holds seats & enters Step 3
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Guest User', phone: '0901234567', email });

  await expect(page.getByText('20 ★')).toBeVisible();
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();
  await expect(page).toHaveURL(/step=3/);
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await expect(page.locator('aside').getByText(/I\d+, I\d+/)).toBeVisible();
  // P3: Sidebar date formatted as DD/MM/YYYY (not YYYY-MM-DD)
  await expect(page.locator('aside')).toContainText(/\d{2}\/\d{2}\/\d{4}/);

  // P1-3, P1-4, P2-5: Browser Back from Step 3 -> Step 2 keeps own held seats enabled & selected + timer alive
  await page.goBack();
  await expect(page).toHaveURL(/step=2/);
  await expect(page.getByText('Màn hình')).toBeVisible();
  await expect(page.getByText('Đã chọn: 2/8')).toBeVisible();
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page).toHaveURL(/step=3/);
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();

  // 5. BookingStepper typography (Nunito Sans), 5 new labels & done ticks
  const stepper = page.getByRole('navigation', { name: 'Tiến trình đặt vé' });
  const fontFamily = await stepper.evaluate((el) => getComputedStyle(el).fontFamily);
  expect(fontFamily).toMatch(/Nunito Sans|sans-serif/i);
  expect(fontFamily).not.toMatch(/Times New Roman|Georgia|(?<!sans-)serif/i);
  for (const label of ['Chọn suất chiếu', 'Chọn ghế', 'Chọn bắp nước', 'Thanh toán', 'Nhận vé']) {
    await expect(stepper).toContainText(label);
  }
  await expect(stepper.getByTestId('step-done-1')).toBeVisible();
  await expect(stepper.getByTestId('step-done-2')).toBeVisible();

  await verifyGeolocation(page);
});
