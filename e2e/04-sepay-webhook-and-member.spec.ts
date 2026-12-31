import { expect } from '@playwright/test';
import { expectRejection, test, withGuest } from './helpers/browser';
import { fillRegisterForm, parseVndAmount, readSepaySecret } from './helpers/testUtils';
import { findBookableShowtime, quickBook } from './helpers/showtimeUtils';
import { sendSepayWebhook } from './helpers/paymentUtils';
import { verifyRedeem } from './helpers/redeem';

test('04 - Local SePay webhook -> auto Step 5 QR -> Member profile, tickets & stars', async ({ page }) => {
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const secret = readSepaySecret();
  const st = await findBookableShowtime(page, 2);

  // 1. Register user via UI
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Pay User', phone: '0903334445', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  // 2. QuickBooking -> select 2 seats C1, C2 -> Step 3 -> Step 4
  await quickBook(page, st);

  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(2).locator('button').nth(0).click();
  await seatRows.nth(2).locator('button').nth(1).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();

  // 3. Apply GALAXY20 + 20 Stars -> create VietQR booking
  await page.getByPlaceholder('Nhập mã giảm giá').fill('GALAXY20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText(/Áp dụng thành công mã GALAXY20/)).toBeVisible();
  await page.getByRole('button', { name: '20 Stars', exact: true }).click();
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

  // 5. Verify /tai-khoan Profile edit + Modal Success, Password change (Fail/Success)
  await page.goto('/tai-khoan');
  await page.getByLabel('Họ và tên đệm').fill('Nguyễn Hải');
  await page.getByLabel('Tên', { exact: true }).fill('Nam');
  await page.locator('input[type="tel"]').first().fill('0988111222');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Cập nhật thông tin thành công')).toBeVisible();
  await page.getByRole('button', { name: 'Đã hiểu' }).click();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nguyễn Hải Nam' })).toBeVisible();
  await expect(page.locator('input[type="tel"]').first()).toHaveValue('0988111222');

  // Password change: wrong current password -> Error Modal; valid -> Success Modal
  await page.getByPlaceholder('Nhập mật khẩu hiện tại').fill('WrongPass999');
  await page.getByPlaceholder('Tối thiểu 6 ký tự').fill('NewPass123!');
  await page.getByPlaceholder('Nhập lại mật khẩu mới').fill('NewPass123!');
  await expectRejection(page, 'POST', '/api/member/change-password', 400, () =>
    page.getByRole('button', { name: 'Cập nhật mật khẩu' }).click());
  await expect(page.getByText('Mật khẩu hiện tại không đúng')).toBeVisible();
  await page.getByRole('button', { name: 'Đóng', exact: true }).last().click();

  await page.getByPlaceholder('Nhập mật khẩu hiện tại').fill('Password123');
  await page.getByRole('button', { name: 'Cập nhật mật khẩu' }).click();
  await expect(page.getByText('Đổi mật khẩu thành công')).toBeVisible();
  await page.getByRole('button', { name: 'Đã hiểu' }).click();

  // 6. Tickets tab: Vietnamese badge, DD/MM/YYYY date & TicketDetailModal
  await page.getByRole('button', { name: /Lịch sử đặt vé/ }).click();
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.getByText('Đã thanh toán').first()).toBeVisible();
  await page.getByRole('button', { name: /Xem chi tiết & Mã QR/ }).first().click();
  const detailDialog = page.locator('[role="dialog"]');
  await expect(detailDialog).toContainText('Chi Tiết Vé & Mã QR');
  await expect(detailDialog).toContainText(bookingCode);
  await expect(detailDialog).toContainText('Chi tiết thanh toán');
  await expect(detailDialog.getByRole('button', { name: /Sao chép mã vé/ })).toBeVisible();
  await detailDialog.locator('button[aria-label="Đóng"]').click();
  await expect(detailDialog).toHaveCount(0);

  // 7. Stars tab: clean displayRef (GLX... no raw UUID)
  const expectedEarned = Math.floor((totalAmount * 0.03) / 1000 + 0.5);
  await page.getByRole('button', { name: 'Đổi điểm Stars' }).click();
  await expect(page.getByText(`${expectedEarned} Stars`).first()).toBeVisible();
  await expect(page.getByText(`Đặt vé ${bookingCode}`).first()).toBeVisible();
  await expect(page.getByText('+20 ★')).toBeVisible();
  await expect(page.getByText('-20 ★')).toBeVisible();
  await expect(page.getByText(`+${expectedEarned} ★`)).toBeVisible();

  // 8. Second user: redeem 20 Stars -> E-Voucher STAR-XXXXXX -> concurrency & ownership check
  await withGuest(page, (guest) => verifyRedeem(page, guest, st.id));
});
