import { expect, type Page } from '@playwright/test';

export async function verifyHomeAndHeader(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'PHIM', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'GÓC ĐIỆN ẢNH', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'TIN KHUYẾN MÃI', exact: true })).toBeVisible();

  // Verify CINEMAVERSE logo on Header & Footer loads cleanly
  const headerLogo = page.locator('header img[src="/logo-cinemaverse.png"]').first();
  const footerLogo = page.locator('footer img[src="/logo-cinemaverse.png"]').first();
  await expect(headerLogo).toHaveAttribute('alt', /CINEMAVERSE/);
  await expect(footerLogo).toHaveAttribute('alt', /CINEMAVERSE/);
  await expect.poll(() => headerLogo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => footerLogo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  await expect.poll(() => page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('img'));
    return imgs
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        const inViewport =
          rect.width > 0 && rect.height > 0 &&
          rect.top < window.innerHeight && rect.bottom > 0 &&
          rect.left < window.innerWidth && rect.right > 0;
        return inViewport && (!img.complete || img.naturalWidth === 0);
      })
      .map((img) => img.src);
  })).toEqual([]);

  // Test all 4 Header dropdowns across 1440x900, 1280x800, 1024x768 + verify Phim posters & viewport bounds
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' });
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(vp);
    await nav.getByRole('link', { name: 'Phim', exact: true }).hover();
    await expect(nav.getByRole('link', { name: 'Phim đang chiếu' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Phim sắp chiếu' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Phim IMAX' })).toBeVisible();
    if (vp.width >= 1280) {
      const phimMenuBox = await nav.locator('[role="menu"]').first().boundingBox();
      expect(phimMenuBox!.x).toBeGreaterThanOrEqual(0);
      expect(phimMenuBox!.x + phimMenuBox!.width).toBeLessThanOrEqual(vp.width);
      await expect.poll(() => nav.locator('[role="menu"] img').first().evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    }

    await nav.getByRole('link', { name: 'Góc Điện Ảnh', exact: true }).hover();
    await expect(nav.getByRole('menuitem', { name: 'Blog Điện Ảnh' })).toBeVisible();

    await nav.getByRole('link', { name: 'Sự Kiện', exact: true }).hover();
    await expect(nav.getByRole('menuitem', { name: 'Ưu đãi' })).toBeVisible();

    await nav.getByRole('link', { name: 'Rạp/Giá Vé', exact: true }).hover();
    await expect(nav.getByRole('button', { name: /TP\. Hồ Chí Minh/ })).toBeVisible();
  }

  // Click sub-items and confirm dropdown closes immediately (no stuck dropdown)
  await page.setViewportSize({ width: 1440, height: 900 });
  await nav.getByRole('link', { name: 'Phim', exact: true }).hover();
  await nav.getByRole('link', { name: 'Phim sắp chiếu' }).click();
  await expect(page).toHaveURL(/\/phim-sap-chieu$/);
  await expect(nav.getByRole('link', { name: 'Phim', exact: true })).toHaveAttribute('aria-expanded', 'false');

  await nav.getByRole('link', { name: 'Góc Điện Ảnh', exact: true }).hover();
  await nav.getByRole('menuitem', { name: 'Blog Điện Ảnh' }).click();
  await expect(page).toHaveURL(/\/binh-luan-phim\?tab=blog$/);
  await expect(nav.getByRole('link', { name: 'Góc Điện Ảnh', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main select').first()).toHaveValue('blog');

  await nav.getByRole('link', { name: 'Sự Kiện', exact: true }).hover();
  await nav.getByRole('menuitem', { name: 'Ưu đãi' }).click();
  await expect(page).toHaveURL(/\/khuyen-mai$/);
  await expect(nav.getByRole('link', { name: 'Sự Kiện', exact: true })).toHaveAttribute('aria-expanded', 'false');

  await nav.getByRole('link', { name: 'Rạp/Giá Vé', exact: true }).hover();
  const firstCinemaItem = nav.locator('a[role="menuitem"][href^="/rap-gia-ve/"]').first();
  await expect(firstCinemaItem).toBeVisible();
  await firstCinemaItem.click();
  await expect(page).toHaveURL(/\/rap-gia-ve\/.+/);
  await expect(nav.getByRole('link', { name: 'Rạp/Giá Vé', exact: true })).toHaveAttribute('aria-expanded', 'false');

  // At 1024x768: HeaderSearch opens with 0px shift on <nav> & closes on Escape
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  const navBoxBefore = await nav.boundingBox();
  await page.locator('button[aria-label="Tìm kiếm"]').click();
  const searchInput = page.getByPlaceholder('Tìm kiếm phim...');
  await expect(searchInput).toBeVisible();
  const navBoxAfter = await nav.boundingBox();
  expect(Math.round(navBoxAfter!.x - navBoxBefore!.x)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(searchInput).toHaveCount(0);

  // Keyboard focus opens Góc Điện Ảnh dropdown
  await nav.getByRole('link', { name: 'Góc Điện Ảnh', exact: true }).focus();
  await expect(nav.getByRole('menuitem', { name: 'Bình Luận Phim' })).toBeVisible();

  return nav;
}
