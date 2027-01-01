import { expect, type Page } from '@playwright/test';

export async function verifyStaffCatalogRestrictions(page: Page) {
  await page.goto('/admin/showtimes');
  await expect(page.getByRole('button', { name: 'Lập lịch hàng loạt' })).toHaveCount(0);
  await expect(page.getByRole('columnheader', { name: 'Giá vé' })).toHaveCount(0);

  await page.goto('/admin/movies');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();

  await page.goto('/admin/cinemas');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();
}

export async function verifyAdminPhase3CatalogFlow(page: Page) {
  const ts = Date.now();
  const slug = `e2e-movie-${ts}`;
  const movieName = `E2E Film ${ts}`;
  const comboName = `E2E Combo ${ts}`;
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });

  // 1. Movies CRUD
  await adminNav.getByRole('link', { name: 'Phim', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/movies$/);
  await page.getByRole('button', { name: 'Thêm phim mới' }).click();
  const movieDialog = page.locator('[role="dialog"]');
  await movieDialog.getByLabel(/Tên phim/).fill(movieName);
  await movieDialog.getByLabel(/Slug/).fill(slug);
  await movieDialog.getByRole('button', { name: 'Tạo phim' }).click();
  await expect(page.getByText(movieName)).toBeVisible();

  // 2. Batch Showtimes
  await adminNav.getByRole('link', { name: 'Lịch chiếu', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/showtimes$/);
  await page.getByRole('button', { name: 'Lập lịch hàng loạt' }).click();
  const batchDialog = page.locator('[role="dialog"]');
  await batchDialog.getByLabel('Chọn phim').selectOption({ label: movieName });
  const cinemaSelect = batchDialog.getByLabel('Chọn rạp');
  await expect(cinemaSelect.locator('option')).not.toHaveCount(1);
  await cinemaSelect.selectOption({ index: 1 });
  const roomSelect = batchDialog.getByLabel('Chọn phòng');
  await expect(roomSelect.locator('option')).not.toHaveCount(1);
  await roomSelect.selectOption({ index: 1 });
  await batchDialog.getByRole('button', { name: '19:00', exact: true }).click();
  await batchDialog.getByPlaceholder('HH:mm').fill('06:00');
  await batchDialog.getByRole('button', { name: '+', exact: true }).click();
  await batchDialog.getByRole('button', { name: /Tạo \d+ suất/ }).click();
  await expect(batchDialog.getByText(/Đã tạo 1 suất/)).toBeVisible();
  await batchDialog.locator('button[aria-label="Đóng"]').click();

  // 3. Combo CRUD + Toggle
  await adminNav.getByRole('link', { name: 'Combo & Voucher' }).click();
  await page.getByRole('button', { name: 'Combo Bắp Nước' }).click();
  await page.getByRole('button', { name: 'Thêm combo' }).click();
  const comboDialog = page.locator('[role="dialog"]');
  await comboDialog.getByPlaceholder(/Tên combo/).fill(comboName);
  await comboDialog.getByRole('button', { name: 'Tạo combo' }).click();
  const comboCard = page.locator('div.rounded-lg.border', { hasText: comboName });
  await expect(comboCard).toBeVisible();
  await comboCard.getByRole('button', { name: 'Đang bán' }).click();
  await expect(comboCard.getByRole('button', { name: 'Tạm ẩn' })).toBeVisible();
}
