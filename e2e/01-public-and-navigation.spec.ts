import { expect, test } from '@playwright/test';
import { attachErrorGuards } from './helpers/testUtils';

test('01 - Public pages, media integrity, lite YouTube trailer & 404', async ({ page }) => {
  const errors = attachErrorGuards(page);

  await page.goto('/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'PHIM', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'GÓC ĐIỆN ẢNH', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'TIN KHUYẾN MÃI', exact: true })).toBeVisible();

  await page.waitForLoadState('networkidle');
  const brokenImages = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('img'));
    return imgs
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        const inViewport =
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top < window.innerHeight &&
          rect.bottom > 0 &&
          rect.left < window.innerWidth &&
          rect.right > 0;
        return inViewport && (!img.complete || img.naturalWidth === 0);
      })
      .map((img) => img.src);
  });
  expect(brokenImages, `Broken visible images: ${brokenImages.join(', ')}`).toEqual([]);

  const firstMovieLink = page.locator('article h3 a').first();
  await expect(firstMovieLink).toBeVisible();
  await firstMovieLink.click();
  await expect(page).toHaveURL(/\/dat-ve\/.+/);

  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  const playBtn = page.locator('button[aria-label="Xem trailer"]');
  if (await playBtn.isVisible()) {
    await playBtn.click();
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(1);
    await page.locator('button[aria-label="Đóng"]').click();
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  }

  for (const route of ['/rap-gia-ve', '/khuyen-mai', '/binh-luan-phim']) {
    await page.goto(route);
    await expect(page.locator('main')).toBeVisible();
  }

  await page.goto('/khong-ton-tai');
  await expect(page.getByText('404')).toBeVisible();

  errors.assertClean();
});
