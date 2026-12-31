import { execFileSync } from 'node:child_process';
import { expect, type Page } from '@playwright/test';

export async function verifyStaffUsersAndCmsBlocked(page: Page) {
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });
  await expect(adminNav.getByRole('link', { name: 'Thành viên & Nhân sự' })).toHaveCount(0);
  await expect(adminNav.getByRole('link', { name: 'Nội dung CMS' })).toHaveCount(0);

  await page.goto('/admin/users');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();
  await page.goto('/admin/cms');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();
}

export async function verifyAdminUsersAndCmsFlow(page: Page) {
  const ts = Date.now();
  const memberEmail = `e2e_member_${ts}@galaxy.vn`;
  const promoSlug = `e2e-promo-${ts}`;
  const promoTitle = `E2E Ưu Đãi ${ts}`;
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });

  // Create a fresh member via isolated API request (reset local E2E register rate-limit counter accumulated across specs 02..05)
  execFileSync(process.execPath, ['-e', "import('./e2e/helpers/localD1.mjs').then(m=>m.execute(\"DELETE FROM auth_rate_limits WHERE rate_key='register:local-client'\"))"], { stdio: 'pipe' });
  const memberCtx = await page.context().browser()!.newContext({ baseURL: page.url().split('/admin')[0] });
  const regRes = await memberCtx.request.post('/api/auth/register', {
    data: {
      name: 'E2E Target Member', email: memberEmail, phone: `09${String(ts).slice(-8)}`,
      gender: 'MALE', birthDate: '1999-05-10', password: 'Password123!', confirmPassword: 'Password123!', acceptTerms: true,
    },
    headers: { Origin: page.url().split('/admin')[0] },
  });
  expect(regRes.status()).toBe(201);

  // 1. Admin opens /admin/users, finds member, adds +50 Stars, locks account -> verify login returns 403 ACCOUNT_DISABLED -> unlocks
  await adminNav.getByRole('link', { name: 'Thành viên & Nhân sự' }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.getByPlaceholder('Tìm Email, SĐT, Họ tên...').fill(memberEmail);
  const row = page.locator('tbody tr', { hasText: memberEmail });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Chi tiết' }).click();

  const detailDialog = page.locator('[role="dialog"]');
  await detailDialog.getByRole('button', { name: 'Điều chỉnh Stars' }).click();
  await detailDialog.getByPlaceholder(/Lý do CSKH/).fill('E2E cộng điểm hỗ trợ khách');
  await detailDialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(detailDialog.getByText('70 ★')).toBeVisible();

  await detailDialog.getByRole('button', { name: 'Khóa tài khoản' }).click();
  const lockDialog = page.locator('[role="alertdialog"]');
  await lockDialog.locator('input[type="text"]').fill('E2E kiểm tra khóa tài khoản');
  await lockDialog.getByRole('button', { name: 'Xác nhận khóa' }).click();
  await expect(detailDialog.getByText('Đã khóa')).toBeVisible();

  const disabledLogin = await memberCtx.request.post('/api/auth/login', {
    data: { email: memberEmail, password: 'Password123!' },
    headers: { Origin: page.url().split('/admin')[0] },
  });
  expect(disabledLogin.status()).toBe(403);
  await memberCtx.close();

  await detailDialog.getByRole('button', { name: 'Mở khóa tài khoản' }).click();
  await page.getByRole('button', { name: 'Mở khóa', exact: true }).click();
  await expect(detailDialog.getByText('Hoạt động')).toBeVisible();
  await detailDialog.locator('button[aria-label="Đóng"]').click();

  // 2. Admin opens /admin/cms -> creates promotion -> verifies on storefront /khuyen-mai
  await adminNav.getByRole('link', { name: 'Nội dung CMS' }).click();
  await expect(page).toHaveURL(/\/admin\/cms$/);
  await page.getByRole('button', { name: 'Khuyến mãi' }).click();
  await page.getByRole('button', { name: 'Thêm khuyến mãi' }).click();
  const cmsDialog = page.locator('[role="dialog"]');
  await cmsDialog.getByPlaceholder('Tiêu đề khuyến mãi').fill(promoTitle);
  await cmsDialog.getByPlaceholder('slug-khuyen-mai').fill(promoSlug);
  await cmsDialog.getByRole('button', { name: 'Tạo khuyến mãi' }).click();
  await expect(page.getByText(promoTitle)).toBeVisible();
  const pubRes = await page.request.get('/api/promotions');
  expect(await pubRes.text()).toContain(promoSlug);
}
