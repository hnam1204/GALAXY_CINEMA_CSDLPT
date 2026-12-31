import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

  // 3. Guest clicking Tiếp tục opens AuthModal -> wrong password must NOT open SESSION_EXPIRED dialog
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText('Đăng Nhập Tài Khoản')).toBeVisible();
  await page.locator('[role="dialog"] input[type="email"]').fill('nonexistent_guest@galaxy.vn');
  await page.locator('[role="dialog"] input[type="password"]').fill('WrongPassword123');
  await page.locator('[role="dialog"] button[type="submit"]').click();
  await expect(page.locator('[role="dialog"] .text-red-600')).toContainText(/Email hoặc mật khẩu không chính xác/);
  await expect(page.locator('[role="alertdialog"]')).toHaveCount(0);

  // 4. Switch to Register tab, complete 8-field registration -> auto-holds seats & enters Step 3
  await page.getByRole('button', { name: 'Đăng ký ngay' }).click();
  await fillRegisterForm(page, { name: 'E2E Guest User', phone: '0901234567', email });

  await expect(page.getByText('20 ★')).toBeVisible();
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();
  await expect(page).toHaveURL(/step=3/);
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await expect(page.locator('aside').getByText(/I\d+, I\d+/)).toBeVisible();
  // P3: Sidebar date formatted as DD/MM/YYYY (not YYYY-MM-DD)
  await expect(page.locator('aside')).toContainText(/\d{2}\/\d{2}\/\d{4}/);

  // P1-3, P1-4, P2-5: Browser Back from Step 3 -> Step 2 keeps own held seats enabled & selected + timer alive
  await page.goBack();
  await expect(page).toHaveURL(/step=2/);
  await expect(page.getByText('Màn hình')).toBeVisible();
  await expect(page.getByText('Đã chọn: 2/8')).toBeVisible();
  await expect(page.getByText('Thời gian giữ ghế')).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page).toHaveURL(/step=3/);
  await expect(page.getByText('Chọn bắp nước & Combo')).toBeVisible();

  // 5. BookingStepper typography (Nunito Sans), 5 new labels & done ticks
  const stepper = page.getByRole('navigation', { name: 'Tiến trình đặt vé' });
  const fontFamily = await stepper.evaluate((el) => getComputedStyle(el).fontFamily);
  expect(fontFamily).toMatch(/Nunito Sans|sans-serif/i);
  expect(fontFamily).not.toMatch(/Times New Roman|Georgia|(?<!sans-)serif/i);
  for (const label of ['Chọn suất chiếu', 'Chọn ghế', 'Chọn bắp nước', 'Thanh toán', 'Nhận vé']) {
    await expect(stepper).toContainText(label);
  }
  await expect(stepper.getByTestId('step-done-1')).toBeVisible();
  await expect(stepper.getByTestId('step-done-2')).toBeVisible();

  // 6. Zero auto-geolocation on load + On-Demand GPS ("Gần tôi nhất") + Far Cinema notice
  const geoCtx = await page.context().browser()!.newContext({
    baseURL: new URL(page.url()).origin,
    geolocation: { latitude: 10.7769, longitude: 106.7009 },
    permissions: ['geolocation'],
  });
  const geoPage = await geoCtx.newPage();
  await geoPage.addInitScript(() => {
    (window as unknown as { __geoCalls: number }).__geoCalls = 0;
    const orig = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
    navigator.geolocation.getCurrentPosition = (success, error, opts) => {
      (window as unknown as { __geoCalls: number }).__geoCalls += 1;
      return orig(success, error, opts);
    };
  });
  await geoPage.goto('/rap-gia-ve/galaxy-aeon-ha-dong');
  await expect(geoPage.getByRole('heading', { name: 'Galaxy Aeon Mall Hà Đông', exact: true })).toBeVisible();
  expect(await geoPage.evaluate(() => (window as unknown as { __geoCalls: number }).__geoCalls)).toBe(0);

  await geoPage.getByRole('button', { name: 'Gần tôi nhất' }).click();
  await expect(geoPage).toHaveURL(/\/rap-gia-ve\/galaxy-nguyen-du$/);
  await expect(geoPage.getByTestId('active-cinema-distance')).toContainText(/(m|km)$/);

  // P2-3: /u22 "Xem Rạp Gần Nhất" uses HCMC coords -> navigates to HCMC nearest cinema (not Ha Dong)
  await geoPage.locator('header a[href="/u22"]').first().click();
  await expect(geoPage).toHaveURL(/\/u22$/);
  await geoPage.getByRole('button', { name: 'Xem Rạp Gần Nhất' }).click();
  await expect(geoPage).toHaveURL(/\/rap-gia-ve\/galaxy-nguyen-du$/);

  // Far cinema warning (> 30 km) when selecting Hanoi cinema while in HCMC (SPA navigation keeps GPS coords)
  await geoPage.locator('header a[href="/booking"]').first().click();
  await expect(geoPage).toHaveURL(/\/booking$/);
  await geoPage.getByRole('button', { name: 'Hà Nội', exact: true }).click();
  await geoPage.locator('main button:has(img)').first().click();
  await geoPage.locator('main button:not([disabled])').filter({ hasText: /^\d{2}:\d{2}$/ }).first().click();
  await expect(geoPage.getByTestId('far-cinema-notice')).toContainText(/km/);
  await geoCtx.close();

  // 7. Denied geolocation shows gentle info toast without crashing
  const denyCtx = await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin });
  const denyPage = await denyCtx.newPage();
  await denyPage.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => {
      err?.({ code: 1, message: 'User denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    };
  });
  await denyPage.goto('/rap-gia-ve/galaxy-nguyen-du');
  await denyPage.getByRole('button', { name: 'Gần tôi nhất' }).click();
  await expect(denyPage.getByTestId('feedback-toast').first()).toContainText(/Chưa có quyền vị trí/);
  await denyPage.goto('/dat-ve/david');
  await expect(denyPage.locator('[role="alertdialog"]')).toHaveCount(0);
  await expect(denyPage.getByLabel('Chọn khu vực lịch chiếu')).toBeEnabled();
  await denyCtx.close();

  // 8. _headers unlocks geolocation=(self), Home makes 0 GPS calls, /dat-ve/:slug auto-prompts ONCE per session & sorts nearest
  const headersRaw = readFileSync(resolve(process.cwd(), 'public/_headers'), 'utf8');
  expect(headersRaw).toContain('geolocation=(self)');
  expect(headersRaw).not.toContain('geolocation=()');

  const promptCtx = await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin });
  const promptPage = await promptCtx.newPage();
  await promptPage.addInitScript(() => {
    (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls = 0;
    navigator.permissions = {
      query: async () => ({ state: 'prompt' }) as PermissionStatus,
    } as Permissions;
    navigator.geolocation.getCurrentPosition = (_ok, err) => {
      (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls += 1;
      err?.({ code: 1, message: 'Prompt dismissed', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    };
  });
  await promptPage.goto('/');
  await promptPage.waitForTimeout(300);
  expect(await promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(0);
  await promptPage.goto('/dat-ve/david');
  await expect(promptPage.getByRole('heading', { name: 'Lịch Chiếu' })).toBeVisible();
  await expect.poll(() => promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(1);
  await promptPage.goto('/dat-ve/jumanji-open-world');
  await expect(promptPage.getByRole('heading', { name: 'Lịch Chiếu' })).toBeVisible();
  expect(await promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(0);
  await promptCtx.close();

  const movieGeoCtx = await page.context().browser()!.newContext({
    baseURL: new URL(page.url()).origin,
    geolocation: { latitude: 10.7769, longitude: 106.7009 },
    permissions: ['geolocation'],
  });
  const movieGeoPage = await movieGeoCtx.newPage();
  await movieGeoPage.goto('/dat-ve/david');
  const firstScheduleHeading = movieGeoPage.getByTestId('movie-cinema-schedules').locator('h3').first();
  await expect(firstScheduleHeading).toContainText(/Nguyễn Du|Sala|Tân Bình|Kinh Dương Vương|Quang Trung|Huỳnh Tấn Phát/);
  await expect(movieGeoPage.getByTestId('movie-cinema-distance').first()).toContainText(/(m|km)$/);
  await movieGeoCtx.close();

  errors.assertClean();
});
