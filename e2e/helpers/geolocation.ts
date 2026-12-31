import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { withGuest } from './browser';
import { getVnNowDateTime } from './showtimeUtils';

export async function verifyGeolocation(page: Page) {
  const hcm = {
    geolocation: { latitude: 10.7769, longitude: 106.7009 },
    permissions: ['geolocation'],
  };
  // 6. Zero auto-geolocation on load + On-Demand GPS ("Gần tôi nhất") + Far Cinema notice
  await withGuest(page, async (geoPage) => {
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
    await geoPage.locator('main button:has(img)').filter({ hasText: /David/i }).first().click();
    await geoPage.getByLabel('Ngày xem phim').selectOption(getVnNowDateTime(24 * 60).date);
    await geoPage.locator('main button:not([disabled])').filter({ hasText: /^\d{2}:\d{2}$/ }).first().click();
    await expect(geoPage.getByTestId('far-cinema-notice')).toContainText(/km/);
  }, hcm);

  // 7. Denied geolocation shows gentle info toast without crashing
  await withGuest(page, async (denyPage) => {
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
  });

  // 8. _headers unlocks geolocation=(self), Home makes 0 GPS calls, /dat-ve/:slug auto-prompts ONCE per session & sorts nearest
  const headersRaw = readFileSync(resolve(process.cwd(), 'public/_headers'), 'utf8');
  expect(headersRaw).toContain('geolocation=(self)');
  expect(headersRaw).not.toContain('geolocation=()');

  await withGuest(page, async (promptPage) => {
    await promptPage.addInitScript(() => {
      (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls = 0;
      Object.defineProperty(navigator.permissions, 'query', {
        value: async () => ({ state: 'prompt' }),
      });
      navigator.geolocation.getCurrentPosition = (_ok, err) => {
        (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls += 1;
        err?.({ code: 1, message: 'Prompt dismissed', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
      };
    });
    await promptPage.goto('/');
    await expect(promptPage.getByTestId('quick-booking-bar')).toBeVisible();
    expect(await promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(0);
    await promptPage.goto('/dat-ve/david');
    await expect(promptPage.getByRole('heading', { name: 'Lịch Chiếu' })).toBeVisible();
    await expect.poll(() => promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(1);
    await promptPage.goto('/dat-ve/jumanji-open-world');
    await expect(promptPage.getByRole('heading', { name: 'Lịch Chiếu' })).toBeVisible();
    expect(await promptPage.evaluate(() => (window as unknown as { __promptGeoCalls: number }).__promptGeoCalls)).toBe(0);
  });

  await withGuest(page, async (movieGeoPage) => {
    await movieGeoPage.goto('/dat-ve/david');
    await movieGeoPage.getByRole('button', { name: /Ngày mai/ }).first().click();
    const firstScheduleHeading = movieGeoPage.getByTestId('movie-cinema-schedules').locator('h3').first();
    await expect(firstScheduleHeading).toContainText(/Nguyễn Du|Sala|Tân Bình|Kinh Dương Vương|Quang Trung|Huỳnh Tấn Phát/);
    await expect(movieGeoPage.getByTestId('movie-cinema-distance').first()).toContainText(/(m|km)$/);
  }, hcm);
}
