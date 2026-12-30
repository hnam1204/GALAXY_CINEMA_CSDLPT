import { expect, test } from '@playwright/test';
import {
  attachErrorGuards,
  fillRegisterForm,
  findBookableShowtime,
  parseVndAmount,
  setApiTestIp,
} from './helpers/testUtils';

test('02 - Guest QuickBooking, orphan seat, sweetbox pair & auth gate preservation', async ({ page }) => {
  await setApiTestIp(page, '10.0.0.2');
  const errors = attachErrorGuards(page);
  const email = `e2e_user_${Date.now()}@galaxy.vn`;
  const st = await findBookableShowtime(page, 0, true);

  await page.goto('/');
  const movieSelect = page.locator('select[aria-label="Chọn Phim"]');
  await expect(movieSelect.locator('option')).not.toHaveCount(1);
  await movieSelect.selectOption(st.movieSlug);

  const cinemaSelect = page.locator('select[aria-label="Chọn Rạp"]');
  await expect(cinemaSelect).toBeEnabled();
  await cinemaSelect.selectOption(st.cinemaId);

  const dateSelect = page.locator('select[aria-label="Chọn Ngày"]');
  await expect(dateSelect).toBeEnabled();
  await dateSelect.selectOption(st.date);

  const timeSelect = page.locator('select[aria-label="Chọn Suất"]');
  await expect(timeSelect).toBeEnabled();
  await timeSelect.selectOption(st.time);

  await page.getByRole('button', { name: 'Mua vé nhanh' }).click();
  await expect(page).toHaveURL(/\/booking\?.*showtimeId=.+step=2/);
  await expect(page.getByText('Màn hình')).toBeVisible();

  // 1. Orphan seat check: clicking col 2 of row A (row 0, leaving A1 empty)
  const seatRows = page.locator('div[class*="min-w-[480px]"] > div');
  await seatRows.nth(0).locator('button').nth(1).click();
  await expect(page.getByText(/ghế lẻ/i)).toBeVisible();

  // 2. Sweetbox pair check: choose the first enabled adjacent pair in row I.
  const sweetboxLegend = await page.getByText(/Sweetbox \(\d+k\)/).textContent();
  const expectedSweetboxK = Number.parseInt(sweetboxLegend?.match(/(\d+)k/)?.[1] || '190', 10);
  let sweetboxRow = seatRows.nth(8);
  for (let index = 0; index < await seatRows.count(); index += 1) {
    const candidate = seatRows.nth(index);
    if ((await candidate.locator('span').first().textContent())?.trim() === 'I') {
      sweetboxRow = candidate;
      break;
    }
  }
  const sweetboxButtons = sweetboxRow.locator('button');
  let sweetboxStart = -1;
  for (let index = 0; index < (await sweetboxButtons.count()) - 1; index += 1) {
    if (await sweetboxButtons.nth(index).isEnabled() && await sweetboxButtons.nth(index + 1).isEnabled()) {
      sweetboxStart = index;
      break;
    }
  }
  expect(sweetboxStart).toBeGreaterThanOrEqual(0);
  await sweetboxButtons.nth(sweetboxStart).click();
  await expect(page.getByText('Đã chọn: 2/8')).toBeVisible();
  await expect(page.locator('aside').getByText(/I\d+, I\d+/)).toBeVisible();

  const totalText = await page.locator('aside .text-lg').textContent();
  expect(parseVndAmount(totalText || '')).toBe(expectedSweetboxK * 1000);

  // 3. Guest clicking Tiếp tục opens AuthModal instead of going to Step 3
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText('Đăng Nhập Tài Khoản')).toBeVisible();

  // 4. Switch to Register tab, complete 8-field registration -> auto-holds seats & enters Step 3
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Guest User', phone: '0901234567', email });

  await expect(page.getByText('20 ★')).toBeVisible();
  await expect(page.getByText('Chọn Combo Bắp Nước')).toBeVisible();
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await expect(page.locator('aside').getByText(/I\d+, I\d+/)).toBeVisible();

  errors.assertClean();
});
