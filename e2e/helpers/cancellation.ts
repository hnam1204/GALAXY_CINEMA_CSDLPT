import { expect, type Page } from '@playwright/test';
import { expectRejection } from './browser';
import { parseVndAmount } from './testUtils';

export async function verifyCancellation(page: Page, bookingCode: string) {
  // Cancel booking & verify B1, B2 are immediately free again
  let cancelRequests = 0;
  await page.route('**/api/bookings/**', async (route) => {
    if (!route.request().url().endsWith('/cancel')) {
      await route.continue();
      return;
    }
    cancelRequests += 1;
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.getByRole('button', { name: 'Hủy đơn & Chọn lại' }).click();
  const confirmModal = page.locator('[role="alertdialog"]');
  await expect(confirmModal).toBeVisible();
  await expect(confirmModal).toContainText(/Tuyệt đối không hủy nếu bạn đã chuyển khoản/);
  await expect(confirmModal).toHaveAttribute('aria-labelledby', /.+/);
  expect(await confirmModal.evaluate((el) => getComputedStyle(el).zIndex)).toBe('80');

  const confirmCancelBtn = confirmModal.getByRole('button', { name: 'Xác nhận hủy' });
  await confirmCancelBtn.evaluate((element) => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await expect(page.getByText('Màn hình')).toBeVisible();
  await expect(page.getByTestId('feedback-toast').first()).toContainText(/Đã hủy đơn chờ thanh toán/);
  expect(cancelRequests).toBe(1);
  // Cart & total must reset cleanly to 0 đ after cancel
  await expect(page.getByText('Đã chọn: 0/8')).toBeVisible();
  expect(parseVndAmount((await page.locator('aside .text-lg').textContent()) || '')).toBe(0);
  const seatRowsAfter = page.locator('div[class*="min-w-[480px]"] > div');
  await expect(seatRowsAfter.nth(1).locator('button').nth(0)).toBeEnabled();
  await expect(seatRowsAfter.nth(1).locator('button').nth(1)).toBeEnabled();

  // Cancelled ticket in /tai-khoan shows "Đã nhả ghế" instead of blank "Ghế:"
  await page.goto('/tai-khoan?tab=tickets');
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.getByText('Đã nhả ghế').first()).toBeVisible();
  await expect(page.locator('main')).toContainText('B1, B2');
  await expectRejection(page, 'GET', '/api/bookings/GLXKHONGTONTAI99', 404, () =>
    page.goto('/booking?code=GLXKHONGTONTAI99'));
  await expect(page.getByTestId('feedback-toast').first()).toContainText(/không tồn tại|không tìm thấy/i);
  await expect(page).toHaveURL(/\/booking$/);
}
