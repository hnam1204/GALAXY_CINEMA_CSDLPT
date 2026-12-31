import { expect } from '@playwright/test';
import { expectRejection, test } from './helpers/browser';
import { fillRegisterForm, setupUser } from './helpers/testUtils';
import { createCheckinShowtime, bookForCheckin, verifyTicketRefund } from './helpers/checkin';
import { verifyAdminOrdersCsvCancelAndRevenue, verifyStaffOrdersAndRevenueBlocked } from './helpers/adminOrders';
import { verifyAdminPhase3CatalogFlow, verifyStaffCatalogRestrictions } from './helpers/adminCatalog';
import { verifyAdminUsersAndCmsFlow, verifyStaffUsersAndCmsBlocked } from './helpers/adminUsersCms';
import { postHeaders } from './helpers/target';

test('05 - Admin RBAC, AdminLayout, KPI, voucher, alerts, webhooks, audit & QR check-in', async ({
  page,
}) => {
  const email = `e2e_admin_${Date.now()}@galaxy.vn`;
  const voucherCode = `E2E${String(Date.now()).slice(-5)}`;

  // 0. Storefront "/" must NOT load any /admin JS chunk
  const loadedChunks: string[] = [];
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/assets/') && url.endsWith('.js')) loadedChunks.push(url);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(loadedChunks.filter((u) => /Admin/i.test(u))).toEqual([]);

  // 1. Register as MEMBER & confirm /admin is blocked
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Admin Tester', phone: '0905556667', email });
  await page.getByRole('button', { name: 'Bắt đầu khám phá' }).click();
  await expect(page.getByText('20 ★')).toBeVisible();

  await page.goto('/admin');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();

  // 1b. Promote to STAFF -> verify restricted sidebar & direct /admin/audit blocked
  setupUser('staff', email);
  await page.goto('/admin/dashboard');
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });
  await expect(adminNav.getByRole('link', { name: 'Soát vé QR' })).toBeVisible();
  await expect(adminNav.getByRole('link', { name: 'Nhật ký Audit' })).toHaveCount(0);
  await expect(adminNav.getByRole('link', { name: 'Nhật ký Webhook' })).toHaveCount(0);
  await expect(adminNav.getByRole('link', { name: 'Combo & Voucher' })).toHaveCount(0);
  await page.goto('/admin/audit');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();
  await verifyStaffOrdersAndRevenueBlocked(page);
  await verifyStaffCatalogRestrictions(page);
  await verifyStaffUsersAndCmsBlocked(page);

  // 2. Promote to ADMIN -> UserMenuDropdown -> /admin -> /admin/dashboard
  setupUser('admin', email);
  await page.goto('/');
  const userMenuBtn = page.locator('header button', { hasText: 'E2E Admin Tester' });
  await expect(userMenuBtn).toBeVisible();
  await userMenuBtn.hover();
  const adminLink = page.getByRole('link', { name: 'Quản trị hệ thống' });
  await expect(adminLink).toBeVisible();
  await adminLink.click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);

  // 3. Dashboard KPI + 7-day SVG chart visible
  await expect(page.getByText('Tổng doanh thu')).toBeVisible();
  await expect(page.getByText('Đơn đã thanh toán')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Biểu đồ doanh thu 7 ngày gần nhất' })).toBeVisible();

  // 4. Catalog route: create voucher -> toggle off -> reload -> confirm off
  await adminNav.getByRole('link', { name: 'Combo & Voucher' }).click();
  await expect(page).toHaveURL(/\/admin\/catalog$/);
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
  await expect(
    page.locator('div.flex.items-center.justify-between', { hasText: voucherCode }).getByRole('button', { name: 'Đã tắt' }),
  ).toBeVisible();

  const showtimeId = await createCheckinShowtime(page);
  const underCode = await bookForCheckin(page, showtimeId, ['A1', 'A2'], -10_000);

  await adminNav.getByRole('link', { name: 'Cảnh báo thanh toán' }).click();
  await expect(page).toHaveURL(/\/admin\/alerts$/);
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

  const cancelled = await page.request.post(`/api/bookings/${underCode}/cancel`, { headers: postHeaders });
  expect(cancelled.status()).toBe(200);
  await verifyTicketRefund(page, showtimeId);
  const paidCode = await bookForCheckin(page, showtimeId, ['B1', 'B2']);
  const statusRes = await page.request.get(`/api/bookings/${paidCode}/status`);
  const statusJson = (await statusRes.json()) as { data: { qrToken: string } };
  const qrToken = statusJson.data.qrToken;
  expect(qrToken).toBeTruthy();

  await adminNav.getByRole('link', { name: 'Soát vé QR' }).click();
  await expect(page).toHaveURL(/\/admin\/checkin$/);
  await page.reload();
  const qrInput = page.getByPlaceholder(/Quét QR token/);
  const submitBtn = page.getByRole('button', { name: 'Soát vé', exact: true });

  await qrInput.fill(`${qrToken.slice(0, -2)}${qrToken.endsWith('ff') ? '00' : 'ff'}`);
  await expectRejection(page, 'POST', '/api/admin/checkin', 400, () => submitBtn.click());
  await expect(page.getByText('VÉ KHÔNG HỢP LỆ')).toBeVisible();

  await qrInput.fill(qrToken);
  await submitBtn.click();
  await expect(page.getByText(/VÉ HỢP LỆ/)).toBeVisible();

  await qrInput.fill(qrToken);
  await expectRejection(page, 'POST', '/api/admin/checkin', 409, () => submitBtn.click());
  await expect(page.getByText('VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ')).toBeVisible();

  // 4b. Orders list, CSV export, PENDING cancel & Revenue summary
  await verifyAdminOrdersCsvCancelAndRevenue(page, showtimeId, paidCode);
  await verifyAdminPhase3CatalogFlow(page);
  await verifyAdminUsersAndCmsFlow(page);

  // 5. Audit & Webhooks routes (including direct reload + JSON diff modal)
  await adminNav.getByRole('link', { name: 'Nhật ký Audit' }).click();
  await expect(page).toHaveURL(/\/admin\/audit$/);
  await page.reload();
  await expect(page.locator('tbody').getByText('CMS_PROMOTION_CREATED').first()).toBeVisible();
  await page.getByRole('button', { name: 'Xem JSON' }).first().click();
  await expect(page.getByText('Before JSON')).toBeVisible();
  await expect(page.getByText('After JSON')).toBeVisible();
  await page.locator('[role="dialog"] button[aria-label="Đóng"]').click();

  await adminNav.getByRole('link', { name: 'Nhật ký Webhook' }).click();
  await expect(page).toHaveURL(/\/admin\/webhooks$/);
  await page.reload();
  await expect(page.getByText(paidCode).first()).toBeVisible();

  // 6. Dark theme scoped to AdminLayout; Storefront "/" stays white
  await page.getByRole('button', { name: 'Chuyển giao diện tối' }).click();
  await expect(page.locator('[data-admin-theme="dark"]')).toBeVisible();
  await page.getByRole('link', { name: 'Về trang khách' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('header img[src="/logo-cinemaverse.png"]').first()).toBeVisible();
  await expect(page.locator('div.min-h-screen.bg-white').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});
