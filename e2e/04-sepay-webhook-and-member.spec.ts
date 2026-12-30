import { expect, test } from '@playwright/test';
import {
  attachErrorGuards,
  findBookableShowtime,
  parseVndAmount,
  readSepaySecret,
  sendSepayWebhook,
  setApiTestIp,
} from './helpers/testUtils';

test('04 - Real SePay webhook -> auto Step 5 QR -> Member profile, tickets & stars', async ({ page }) => {
  await setApiTestIp(page, '10.0.0.4');
  const errors = attachErrorGuards(page);
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const secret = readSepaySecret();
  const st = await findBookableShowtime(page, 2);

  // 1. Register user via UI
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await page.getByPlaceholder('Nguyễn Văn A').fill('E2E Pay User');
  await page.getByPlaceholder('0901234567').fill('0903334445');
  await page.getByPlaceholder('Nhập Email').fill(email);
  await page.getByPlaceholder('Tối thiểu 6 ký tự').fill('Password123');
  await page.getByPlaceholder('Nhập lại mật khẩu').fill('Password123');
  await page.getByRole('button', { name: 'Hoàn Tất Đăng Ký' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  // 2. QuickBooking -> select 2 seats C1, C2 -> Step 3 -> Step 4
  await page.locator('select[aria-label="Chọn Phim"]').selectOption(st.movieSlug);
  await page.locator('select[aria-label="Chọn Rạp"]').selectOption(st.cinemaId);
  await page.locator('select[aria-label="Chọn Ngày"]').selectOption(st.date);
  await page.locator('select[aria-label="Chọn Suất"]').selectOption(st.time);
  await page.getByRole('button', { name: 'Mua vé nhanh' }).click();
  await expect(page.getByText('Màn hình')).toBeVisible();

  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(2).locator('button').nth(0).click();
  await seatRows.nth(2).locator('button').nth(1).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText('Chọn Combo Bắp Nước')).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // 3. Apply GALAXY20 + 20 Stars -> create VietQR booking
  await page.getByPlaceholder('Nhập mã giảm giá').fill('GALAXY20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText(/Áp dụng thành công mã GALAXY20/)).toBeVisible();
  await page.getByLabel(/Dùng 20 Stars/).click();
  await expect(page.getByText(/Stars giảm 20\.000 đ/)).toBeVisible();

  await page.getByRole('button', { name: 'Thanh toán VietQR' }).click();
  await expect(page).toHaveURL(/\/booking\?code=GLX[A-Z0-9]{6}/);
  const bookingCode = new URL(page.url()).searchParams.get('code') || '';
  const totalAmount = parseVndAmount((await page.locator('aside .text-lg').textContent()) || '');
  expect(totalAmount).toBeGreaterThan(0);

  // 4. Send real SePay webhook -> do NOT click anything -> wait for auto Step 5
  const wh = await sendSepayWebhook({
    txId: Math.floor(100_000_000 + Math.random() * 800_000_000),
    bookingCode,
    amount: totalAmount,
    secret,
  });
  expect(wh.status).toBe(200);

  await expect(page.getByText('Thanh Toán & Đặt Vé Thành Công!')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.locator('main svg').first()).toBeVisible();

  // 5. Verify /tai-khoan Profile edit + F5, Tickets tab, and Stars ledger (10 Stars)
  await page.goto('/tai-khoan');
  const nameInput = page.locator('input[type="text"]').first();
  const phoneInput = page.locator('input[type="tel"]').first();
  await nameInput.fill('E2E Updated Name');
  await phoneInput.fill('0988111222');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Đã cập nhật thông tin tài khoản.')).toBeVisible();

  await page.reload();
  await expect(page.locator('input[type="text"]').first()).toHaveValue('E2E Updated Name');
  await expect(page.locator('input[type="tel"]').first()).toHaveValue('0988111222');

  await page.getByRole('button', { name: /Lịch sử đặt vé/ }).click();
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.getByText('PAID')).toBeVisible();

  await page.getByRole('button', { name: 'Đổi điểm Stars' }).click();
  await expect(page.getByText('10 Stars').first()).toBeVisible();
  await expect(page.getByText('+20 ★')).toBeVisible();
  await expect(page.getByText('-20 ★')).toBeVisible();
  await expect(page.getByText('+10 ★')).toBeVisible();

  errors.assertClean();
});
