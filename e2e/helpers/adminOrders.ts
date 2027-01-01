import { expect, type Page } from '@playwright/test';
import { getMemberBuyerRequest } from './checkin';
import { postHeaders } from './target';

export async function verifyStaffOrdersAndRevenueBlocked(page: Page): Promise<void> {
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });
  await expect(adminNav.getByRole('link', { name: 'Đơn hàng' })).toBeVisible();
  await expect(adminNav.getByRole('link', { name: 'Doanh thu' })).toHaveCount(0);
  await adminNav.getByRole('link', { name: 'Đơn hàng' }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(page.getByRole('button', { name: 'Xuất CSV' })).toHaveCount(0);
  await expect(page.locator('th', { hasText: 'Tổng tiền' })).toHaveCount(0);
  await page.goto('/admin/revenue');
  await expect(page.getByText('Không Có Quyền Truy Cập')).toBeVisible();
}

export async function verifyAdminOrdersCsvCancelAndRevenue(
  page: Page,
  showtimeId: string,
  paidCode: string,
): Promise<void> {
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });

  // Create a PENDING order via MEMBER buyer so ADMIN can cancel it from /admin/orders UI
  const buyer = await getMemberBuyerRequest(page);
  const holdRes = await buyer.post(`/api/showtimes/${showtimeId}/seats/hold`, {
    headers: postHeaders, data: { seats: ['C1'] },
  });
  expect(holdRes.status()).toBe(200);
  const { data: { holdToken } } = (await holdRes.json()) as { data: { holdToken: string } };
  const bookRes = await buyer.post('/api/bookings', {
    headers: postHeaders,
    data: { showtimeId, holdToken, seats: ['C1'], combos: [], paymentMethod: 'sepay' },
  });
  expect(bookRes.status()).toBe(201);
  const { data: { bookingCode: pendingCode } } = (await bookRes.json()) as { data: { bookingCode: string } };

  await adminNav.getByRole('link', { name: 'Đơn hàng' }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(page.locator('tbody').getByText(paidCode)).toBeVisible();

  // Verify CSV export endpoint returns 200 text/csv
  const csvRes = await page.request.get('/api/admin/orders/export');
  expect(csvRes.status()).toBe(200);
  expect(csvRes.headers()['content-type']).toContain('text/csv');

  // Open PENDING order detail -> cancel with reason -> status updates to Đã hủy
  const pendingRow = page.locator('tbody tr', { hasText: pendingCode });
  await expect(pendingRow).toBeVisible();
  await pendingRow.getByRole('button', { name: 'Chi tiết' }).click();
  await page.getByRole('button', { name: 'Hủy đơn này' }).click();
  await page.getByPlaceholder(/Nhập lý do thao tác/).fill('E2E hủy đơn PENDING kiểm thử');
  await page.getByRole('button', { name: 'Xác nhận hủy đơn' }).click();
  await expect(page.getByTestId('feedback-toast').first()).toContainText(`Đã hủy đơn ${pendingCode}`);
  await page.locator('[role="dialog"] button[aria-label="Đóng"]').click();
  await expect(page.locator('tbody tr', { hasText: pendingCode })).toContainText('Đã hủy');

  // Open /admin/revenue -> 4 KPI cards + cinema/movie rankings
  await adminNav.getByRole('link', { name: 'Doanh thu' }).click();
  await expect(page).toHaveURL(/\/admin\/revenue$/);
  await expect(page.getByText('Doanh thu đơn PAID', { exact: true })).toBeVisible();
  await expect(page.getByText('Tiền thực thu SePay')).toBeVisible();
  await expect(page.getByText('Giá trị đã hoàn')).toBeVisible();
  await expect(page.getByText('Doanh thu theo Cụm Rạp')).toBeVisible();
  await expect(page.getByText('Doanh thu theo Phim')).toBeVisible();
}
