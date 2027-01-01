import { expect } from '@playwright/test';
import { test } from './helpers/browser';
import { fillRegisterForm, setupUser } from './helpers/testUtils';
import { createCheckinShowtime, disposeMemberBuyerRequest } from './helpers/checkin';
import { verifyAlertsAndQrCheckin } from './helpers/adminAlertsCheckin';
import { verifyAdminOrdersCsvCancelAndRevenue, verifyStaffOrdersAndRevenueBlocked } from './helpers/adminOrders';
import { verifyAdminPhase3CatalogFlow, verifyStaffCatalogRestrictions } from './helpers/adminCatalog';
import { verifyAdminUsersAndCmsFlow, verifyStaffUsersAndCmsBlocked } from './helpers/adminUsersCms';
import { verifyAdminDashboardResponsive, verifyAdminPortalRoleSeparation } from './helpers/adminPortalFlow';

test('05 - Admin RBAC, Portal Login, Command Center, catalog, alerts & QR check-in', async ({ page }) => {
  test.setTimeout(120_000);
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

  // 1b. Promote to STAFF -> verify restricted sidebar & direct /admin/* blocked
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

  // 1c. Logout -> test /admin/login guest redirect, MEMBER rejection, STAFF/ADMIN auto-redirect & Header role separation
  await page.goto('/admin/dashboard');
  await page.locator('aside').getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  setupUser('member', email);
  await verifyAdminPortalRoleSeparation(page, email);

  // 2. Command Center Dashboard KPI, Catalog Strip, Chart & Responsive check
  await expect(page.getByText('Tổng doanh thu')).toBeVisible();
  await expect(page.getByText('Đơn PAID & Combo F&B')).toBeVisible();
  await expect(page.getByText('Top Phim 7 Ngày')).toBeVisible();
  await expect(page.getByText('Đơn đặt vé gần đây')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Biểu đồ doanh thu 7 ngày gần nhất' })).toBeVisible();
  await verifyAdminDashboardResponsive(page);

  // 3. Catalog route: create voucher -> toggle off -> reload -> confirm off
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
  await expect(page.locator('div.flex.items-center.justify-between', { hasText: voucherCode }).getByRole('button', { name: 'Đã tắt' })).toBeVisible();

  const showtimeId = await createCheckinShowtime(page);
  const paidCode = await verifyAlertsAndQrCheckin(page, showtimeId);
  await verifyAdminOrdersCsvCancelAndRevenue(page, showtimeId, paidCode);
  await verifyAdminPhase3CatalogFlow(page);
  await verifyAdminUsersAndCmsFlow(page);

  // 4. Audit & Webhooks routes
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

  // 5. Dark theme scoped to AdminLayout; logout returns to /admin/login, then "/" loads cleanly (0 Admin chunks)
  await page.getByRole('button', { name: 'Chuyển giao diện tối' }).click();
  await expect(page.locator('[data-admin-theme="dark"]')).toBeVisible();
  await page.locator('aside').getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.waitForLoadState('networkidle');
  const afterLogoutChunks: string[] = [];
  page.on('response', (res) => {
    const u = res.url();
    if (u.includes('/assets/') && u.endsWith('.js') && /Admin/i.test(u)) afterLogoutChunks.push(u);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/\/$/);
  expect(afterLogoutChunks).toEqual([]);
  await expect(page.locator('header img[src="/logo-cinemaverse.png"]').first()).toBeVisible();
  await expect(page.locator('div.min-h-screen.bg-white').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await disposeMemberBuyerRequest();
});
