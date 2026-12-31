import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import {
  attachErrorGuards,
  fillRegisterForm,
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
  await fillRegisterForm(page, { name: 'E2E Pay User', phone: '0903334445', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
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
  await page.getByRole('button', { name: 'Cập nhật mật khẩu' }).click();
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
  const ctx2 = await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin });
  const page2 = await ctx2.newPage();
  await setApiTestIp(page2, '10.0.0.41');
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
    data: { showtimeId: st.id, seats: ['D1', 'D2'], combos: [], voucherCode: starCode },
  });
  expect(otherQuote.status()).toBe(403);
  const otherJson = (await otherQuote.json()) as { error?: { code?: string } };
  expect(otherJson.error?.code).toBe('VOUCHER_NOT_OWNED');

  // Concurrency check: grant 30 Stars to user2 -> 2 parallel 20-star redeems -> 1x201 + 1x400
  const wrangler = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');
  execFileSync(
    process.execPath,
    [
      wrangler, 'd1', 'execute', 'galaxy-cinema-db', '--local', '--command',
      `INSERT INTO stars_ledger (id, user_id, delta, type, idempotency_key) SELECT 'e2e-race-' || hex(randomblob(4)), id, 30, 'EARN', 'e2e-race-${Date.now()}' FROM users WHERE email = '${email2}';`,
    ],
    { stdio: 'pipe' },
  );
  const [r1, r2] = await Promise.all([
    page2.request.post('/api/member/stars/redeem', { data: { stars: 20 } }),
    page2.request.post('/api/member/stars/redeem', { data: { stars: 20 } }),
  ]);
  const statuses = [r1.status(), r2.status()].sort((a, b) => a - b);
  expect(statuses).toEqual([201, 400]);
  await ctx2.close();

  errors.assertClean();
});
