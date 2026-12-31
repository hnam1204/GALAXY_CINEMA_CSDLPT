import { expect, test } from '@playwright/test';
import {
  attachErrorGuards,
  fillRegisterForm,
  getVnNowDateTime,
  promoteUserToAdmin,
  readSepaySecret,
  sendSepayWebhook,
  setApiTestIp,
} from './helpers/testUtils';

test('05 - Admin RBAC, dashboard KPI, voucher CRUD, SePay UNDERPAID alert & QR check-in', async ({
  page,
}) => {
  await setApiTestIp(page, '10.0.0.5');
  const errors = attachErrorGuards(page);
  const email = `e2e_admin_${Date.now()}@galaxy.vn`;
  const voucherCode = `E2E${String(Date.now()).slice(-5)}`;
  const secret = readSepaySecret();

  // 1. Register as MEMBER & confirm /admin is blocked
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Admin Tester', phone: '0905556667', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  await page.goto('/admin');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();

  // 2. Promote to ADMIN -> reload -> open UserMenuDropdown -> click Quản trị hệ thống
  promoteUserToAdmin(email);
  await page.goto('/');
  const userMenuBtn = page.locator('header button', { hasText: 'E2E Admin Tester' });
  await expect(userMenuBtn).toBeVisible();
  await userMenuBtn.hover();
  const adminLink = page.getByRole('link', { name: 'Quản trị hệ thống' });
  await expect(adminLink).toBeVisible();
  await adminLink.click();
  await expect(page).toHaveURL(/\/admin$/);

  // 3. Dashboard KPI visible
  await expect(page.getByText('Tổng doanh thu')).toBeVisible();
  await expect(page.getByText('Đơn đã thanh toán')).toBeVisible();

  // 4. Catalog tab: create voucher -> toggle off -> reload -> confirm off
  await page.getByRole('button', { name: 'Suất chiếu & Voucher' }).click();
  await page.getByPlaceholder('Mã (VD: TET2026)').fill(voucherCode);
  await page.getByRole('button', { name: 'Tạo voucher' }).click();
  await expect(page.getByText(voucherCode)).toBeVisible();

  const voucherRow = page.locator('div.flex.items-center.justify-between', { hasText: voucherCode });
  await voucherRow.getByRole('button', { name: 'Đang bật' }).click();
  const toggleDialog = page.locator('[role="alertdialog"]');
  await expect(toggleDialog).toContainText(voucherCode);
  await toggleDialog.getByRole('button', { name: 'Xác nhận tắt' }).click();
  await expect(voucherRow.getByRole('button', { name: 'Đã tắt' })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Suất chiếu & Voucher' }).click();
  await expect(
    page.locator('div.flex.items-center.justify-between', { hasText: voucherCode }).getByRole('button', { name: 'Đã tắt' }),
  ).toBeVisible();

  // 5. Create showtime in current VN time window + UNDERPAID alert + PAID ticket for QR check-in
  const moviesRes = await page.request.get('/api/admin/movies');
  const moviesJson = (await moviesRes.json()) as { data: { id: string }[] };
  const cinemasRes = await page.request.get('/api/cinemas');
  const cinemasJson = (await cinemasRes.json()) as { data: { cinemas: { id: string }[] }[] };
  const { date, time } = getVnNowDateTime(30);

  const stRes = await page.request.post('/api/admin/showtimes', {
    data: {
      movieId: moviesJson.data[0].id,
      cinemaId: cinemasJson.data[0].cinemas[0].id,
      showDate: date,
      showTime: time,
      format: '2D Phụ Đề',
      basePrice: 75000,
      vipPrice: 95000,
      sweetboxPrice: 190000,
    },
  });
  expect(stRes.status()).toBe(201);
  const stJson = (await stRes.json()) as { data: { id: string } };
  const showtimeId = stJson.data.id;

  // 5a. UNDERPAID booking -> alert appears -> resolve alert -> disappears
  const holdUnder = await page.request.post(`/api/showtimes/${showtimeId}/seats/hold`, {
    data: { seats: ['A1', 'A2'] },
  });
  const holdUnderJson = (await holdUnder.json()) as { data: { holdToken: string } };
  const bookUnder = await page.request.post('/api/bookings', {
    data: {
      showtimeId,
      holdToken: holdUnderJson.data.holdToken,
      seats: ['A1', 'A2'],
      combos: [],
      paymentMethod: 'sepay',
    },
  });
  const bookUnderJson = (await bookUnder.json()) as { data: { bookingCode: string; totalAmount: number } };
  const underCode = bookUnderJson.data.bookingCode;

  await sendSepayWebhook({
    txId: Math.floor(100_000_000 + Math.random() * 800_000_000),
    bookingCode: underCode,
    amount: bookUnderJson.data.totalAmount - 10_000,
    secret,
  });

  await page.getByRole('button', { name: 'Tổng quan KPI' }).click();
  await page.reload();
  const alertCard = page.locator('div.rounded.border.border-red-200.bg-white', { hasText: underCode });
  await expect(alertCard).toBeVisible();
  await expect(alertCard.getByText('Thiếu tiền')).toBeVisible();
  await alertCard.getByRole('button', { name: 'Hoàn tiền' }).click();
  const refundDialog = page.locator('[role="alertdialog"]');
  await expect(refundDialog).toContainText(/thu hồi toàn bộ điểm Stars/i);
  const confirmRefundBtn = refundDialog.getByRole('button', { name: 'Xác nhận hoàn tiền' });
  const reasonInput = refundDialog.locator('input[type="text"]');
  await reasonInput.fill('ok');
  await expect(confirmRefundBtn).toBeDisabled();
  await reasonInput.fill('E2E đã hoàn tiền qua TPBank');
  await expect(confirmRefundBtn).toBeEnabled();
  await confirmRefundBtn.click();
  await expect(alertCard).toHaveCount(0);

  // Cancel underpaid pending booking so user can create next booking cleanly
  await page.request.post(`/api/bookings/${underCode}/cancel`);

  // 5b. PAID ticket -> Check-in tab: tampered QR -> Red; valid QR #1 -> Green; valid QR #2 -> Yellow
  const holdPaid = await page.request.post(`/api/showtimes/${showtimeId}/seats/hold`, {
    data: { seats: ['B1', 'B2'] },
  });
  const holdPaidJson = (await holdPaid.json()) as { data: { holdToken: string } };
  const bookPaid = await page.request.post('/api/bookings', {
    data: {
      showtimeId,
      holdToken: holdPaidJson.data.holdToken,
      seats: ['B1', 'B2'],
      combos: [],
      paymentMethod: 'sepay',
    },
  });
  const bookPaidJson = (await bookPaid.json()) as { data: { bookingCode: string; totalAmount: number } };
  const paidCode = bookPaidJson.data.bookingCode;

  await sendSepayWebhook({
    txId: Math.floor(100_000_000 + Math.random() * 800_000_000),
    bookingCode: paidCode,
    amount: bookPaidJson.data.totalAmount,
    secret,
  });
  const statusRes = await page.request.get(`/api/bookings/${paidCode}/status`);
  const statusJson = (await statusRes.json()) as { data: { qrToken: string } };
  const qrToken = statusJson.data.qrToken;
  expect(qrToken).toBeTruthy();

  await page.getByRole('button', { name: 'Soát vé QR' }).click();
  const qrInput = page.getByPlaceholder(/Quét QR token/);
  const submitBtn = page.getByRole('button', { name: 'Soát vé', exact: true });

  // Tampered QR -> Red
  await qrInput.fill(`${qrToken.slice(0, -2)}ff`);
  await submitBtn.click();
  await expect(page.getByText('VÉ KHÔNG HỢP LỆ')).toBeVisible();

  // Valid QR #1 -> Green
  await qrInput.fill(qrToken);
  await submitBtn.click();
  await expect(page.getByText(/VÉ HỢP LỆ/)).toBeVisible();

  // Valid QR #2 -> Yellow (Already checked in)
  await qrInput.fill(qrToken);
  await submitBtn.click();
  await expect(page.getByText('VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ')).toBeVisible();

  errors.assertClean();
});
