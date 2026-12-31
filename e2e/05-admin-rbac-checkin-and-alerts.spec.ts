import { expect } from '@playwright/test';
import { expectRejection, test } from './helpers/browser';
import { fillRegisterForm, setupUser } from './helpers/testUtils';
import { createCheckinShowtime, bookForCheckin, verifyTicketRefund } from './helpers/checkin';
import { postHeaders } from './helpers/target';

test('05 - Admin RBAC, dashboard KPI, voucher CRUD, SePay UNDERPAID alert & QR check-in', async ({
  page,
}) => {
  const email = `e2e_admin_${Date.now()}@galaxy.vn`;
  const voucherCode = `E2E${String(Date.now()).slice(-5)}`;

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
  setupUser('admin', email);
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

  const showtimeId = await createCheckinShowtime(page);
  const underCode = await bookForCheckin(page, showtimeId, ['A1', 'A2'], -10_000);

  await page.getByRole('button', { name: 'Tổng quan KPI' }).click();
  await page.reload();
  const alertCard = page.locator('div.rounded.border.border-red-200.bg-white', { hasText: underCode });
  await expect(alertCard).toBeVisible();
  await expect(alertCard.getByText('Thiếu tiền')).toBeVisible();
  await alertCard.getByRole('button', { name: 'Đóng cảnh báo' }).click();
  const resolveDialog = page.locator('[role="alertdialog"]');
  await expect(resolveDialog).toContainText(/không hủy vé hoặc thu hồi Stars/i);
  const confirmResolveBtn = resolveDialog.getByRole('button', { name: 'Xác nhận đã xử lý' });
  const reasonInput = resolveDialog.locator('input[type="text"]');
  await reasonInput.fill('ok');
  await expect(confirmResolveBtn).toBeDisabled();
  await reasonInput.fill('E2E đã hoàn tiền qua TPBank');
  await expect(confirmResolveBtn).toBeEnabled();
  await confirmResolveBtn.click();
  await expect(page.getByTestId('feedback-toast').first()).toContainText('Vé và điểm Stars được giữ nguyên');
  await expect(alertCard).toHaveCount(0);

  // Cancel underpaid pending booking so user can create next booking cleanly
  const cancelled = await page.request.post(`/api/bookings/${underCode}/cancel`, { headers: postHeaders });
  expect(cancelled.status()).toBe(200);
  await verifyTicketRefund(page, showtimeId);
  // The same pair must be bookable again after a successful refund.
  const paidCode = await bookForCheckin(page, showtimeId, ['B1', 'B2']);
  const statusRes = await page.request.get(`/api/bookings/${paidCode}/status`);
  const statusJson = (await statusRes.json()) as { data: { qrToken: string } };
  const qrToken = statusJson.data.qrToken;
  expect(qrToken).toBeTruthy();

  await page.getByRole('button', { name: 'Soát vé QR' }).click();
  const qrInput = page.getByPlaceholder(/Quét QR token/);
  const submitBtn = page.getByRole('button', { name: 'Soát vé', exact: true });

  // Tampered QR -> Red
  await qrInput.fill(`${qrToken.slice(0, -2)}${qrToken.endsWith('ff') ? '00' : 'ff'}`);
  await expectRejection(page, 'POST', '/api/admin/checkin', 400, () =>
    submitBtn.click());
  await expect(page.getByText('VÉ KHÔNG HỢP LỆ')).toBeVisible();

  // Valid QR #1 -> Green
  await qrInput.fill(qrToken);
  await submitBtn.click();
  await expect(page.getByText(/VÉ HỢP LỆ/)).toBeVisible();

  // Valid QR #2 -> Yellow (Already checked in)
  await qrInput.fill(qrToken);
  await expectRejection(page, 'POST', '/api/admin/checkin', 409, () =>
    submitBtn.click());
  await expect(page.getByText('VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ')).toBeVisible();
});
