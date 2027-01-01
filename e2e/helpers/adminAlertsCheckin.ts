import { expect, type Page } from '@playwright/test';
import { expectRejection } from './browser';
import { bookForCheckin, verifyTicketRefund } from './checkin';
import { postHeaders } from './target';

export async function verifyAlertsAndQrCheckin(page: Page, showtimeId: string): Promise<string> {
  const adminNav = page.getByRole('navigation', { name: 'Điều hướng quản trị' });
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
  const qrToken = ((await statusRes.json()) as { data: { qrToken: string } }).data.qrToken;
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
  return paidCode;
}
