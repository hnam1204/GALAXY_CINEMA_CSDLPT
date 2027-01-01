import { expect, type Page } from '@playwright/test';
import { DEFAULT_PASSWORD, setupUser } from './testUtils';

export async function verifyAdminPortalRoleSeparation(page: Page, email: string) {
  // A. Unauthenticated GUEST visiting /admin/dashboard -> redirected to /admin/login?next=...
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fdashboard/);
  await expect(page.getByRole('heading', { name: 'Đăng Nhập Quản Trị' })).toBeVisible();

  // B. MEMBER attempting login at /admin/login -> rejected & session logged out
  await page.getByLabel('Email nội bộ').fill(email);
  await page.getByLabel('Mật khẩu').fill(DEFAULT_PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập cổng quản trị' }).click();
  await expect(page.getByText('Tài khoản khách hàng không có quyền truy cập Cổng Quản Trị.')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
  const meAfterReject = await page.evaluate(async () => (await fetch('/api/auth/session')).json());
  expect((meAfterReject as { data?: { user?: unknown } }).data?.user).toBeNull();

  // C. Promote to STAFF -> login at /admin/login -> auto-redirect to /admin/checkin
  setupUser('staff', email);
  await page.goto('/admin/login');
  await page.getByLabel('Email nội bộ').fill(email);
  await page.getByLabel('Mật khẩu').fill(DEFAULT_PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập cổng quản trị' }).click();
  await expect(page).toHaveURL(/\/admin\/checkin$/);

  // STAFF dashboard shows operational KPIs only (0 revenue/money text)
  await page.goto('/admin/dashboard');
  await expect(page.getByText('Suất chiếu hôm nay', { exact: true })).toBeVisible();
  await expect(page.getByText('Lấp đầy ghế hôm nay')).toBeVisible();
  await expect(page.getByText('Tổng doanh thu')).toHaveCount(0);

  // Strict Portal Lock for STAFF: visiting "/", "/tai-khoan" immediately redirects to /admin/checkin
  await page.goto('/');
  await expect(page).toHaveURL(/\/admin\/checkin$/);
  await page.goto('/tai-khoan');
  await expect(page).toHaveURL(/\/admin\/checkin$/);

  // Logout via AdminSidebar -> navigates to /admin/login
  await page.locator('aside').getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);

  // D. Promote to ADMIN -> login from storefront AuthModal -> auto-redirect to /admin/dashboard
  setupUser('admin', email);
  await page.goto('/');
  await page.getByRole('button', { name: 'Đăng Nhập' }).click();
  await page.getByPlaceholder('Nhập Email').fill(email);
  await page.getByPlaceholder('Tối thiểu 6 ký tự').fill(DEFAULT_PASSWORD);
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Đăng Nhập' }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);

  // Strict Portal Lock for ADMIN: sidebar has NO "Trang khách" link; "/", "/dat-ve", "/tai-khoan" redirect to /admin/dashboard
  await expect(page.locator('aside').getByRole('link', { name: /Trang khách/i })).toHaveCount(0);
  await page.goto('/');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goto('/dat-ve');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goto('/tai-khoan');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
}

export async function verifyAdminDashboardResponsive(page: Page) {
  await page.goto('/admin/dashboard');
  await expect(page.getByRole('heading', { name: 'Trung Tâm Điều Hành Cinema' })).toBeVisible();
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}
