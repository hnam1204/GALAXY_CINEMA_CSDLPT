import { expect, test } from '@playwright/test';
import { attachErrorGuards } from './helpers/testUtils';

test('01 - Public pages, Header dropdowns, Premium Hall, Search 0-shift, Active state & 404', async ({
  page,
}) => {
  const errors = attachErrorGuards(page);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'PHIM', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'GÓC ĐIỆN ẢNH', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'TIN KHUYẾN MÃI', exact: true })).toBeVisible();

  await page.waitForLoadState('networkidle');

  // Verify CINEMAVERSE logo on Header & Footer loads cleanly
  const headerLogo = page.locator('header img[src="/logo-cinemaverse.png"]').first();
  const footerLogo = page.locator('footer img[src="/logo-cinemaverse.png"]').first();
  await expect(headerLogo).toHaveAttribute('alt', /CINEMAVERSE/);
  await expect(footerLogo).toHaveAttribute('alt', /CINEMAVERSE/);
  expect(await headerLogo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  expect(await footerLogo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  const brokenImages = await page.evaluate(() => {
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
  });
  expect(brokenImages, `Broken visible images: ${brokenImages.join(', ')}`).toEqual([]);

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
      expect(await nav.locator('[role="menu"] img').first().evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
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

  // Header Search -> unaccented query -> /dat-ve/david + Lite YouTube trailer
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('button[aria-label="Tìm kiếm"]').click();
  await page.getByPlaceholder('Tìm kiếm phim...').fill('cau be');
  const resultLink = page.getByTestId('header-search-results').locator('a[href="/dat-ve/david"]');
  await expect(resultLink).toBeVisible();
  await resultLink.click();
  await expect(page).toHaveURL(/\/dat-ve\/david/);
  await expect(page.getByText(/lượt đánh giá/)).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/\bvotes\b/i);

  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  const playBtn = page.locator('button[aria-label="Xem trailer"]');
  if (await playBtn.isVisible()) {
    await playBtn.click();
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(1);
    await page.locator('button[aria-label="Đóng"]').click();
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  }

  // Rạp Đặc Biệt -> /rap-gia-ve/premium-hall + 4 formats (IMAX, Dolby Atmos, 4DX, IMAX Laser) + Active state #F58020
  await nav.getByRole('link', { name: 'Rạp Đặc Biệt', exact: true }).click();
  await expect(page).toHaveURL(/\/rap-gia-ve\/premium-hall$/);
  await expect(page.getByRole('heading', { name: 'RẠP ĐẶC BIỆT' })).toBeVisible();
  for (const fmt of ['IMAX', 'Dolby Atmos', '4DX', 'IMAX Laser']) {
    await expect(page.locator('main').getByText(fmt, { exact: true }).first()).toBeVisible();
  }
  await expect(nav.getByRole('link', { name: 'Rạp Đặc Biệt', exact: true })).toHaveCSS('color', 'rgb(245, 128, 32)');

  // Active states on Sự Kiện (/khuyen-mai) & Góc Điện Ảnh (/binh-luan-phim?tab=blog)
  await page.goto('/khuyen-mai');
  await expect(nav.getByRole('link', { name: 'Sự Kiện', exact: true })).toHaveCSS('color', 'rgb(245, 128, 32)');

  await page.goto('/binh-luan-phim?tab=blog');
  await expect(nav.getByRole('link', { name: 'Góc Điện Ảnh', exact: true })).toHaveCSS('color', 'rgb(245, 128, 32)');
  await expect(page.locator('main select').first()).toHaveValue('blog');
  await expect(page.getByRole('heading', { name: 'BLOG ĐIỆN ẢNH' })).toBeVisible();

  // Footer Tier 2 cinema -> /rap-gia-ve/:slug + Synced Price tabs (P1-1) + Google Maps + Dropdown switch
  const footerCinemaLink = page.locator('footer a[href^="/rap-gia-ve/"]').first();
  const initialHref = (await footerCinemaLink.getAttribute('href')) || '';
  await footerCinemaLink.click();
  await expect(page).toHaveURL(new RegExp(`${initialHref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('iframe[src*="maps.google.com"]')).toBeVisible();
  await expect(page.getByText('95.000 đ').first()).toBeVisible();

  await page.getByRole('button', { name: 'Giá vé IMAX / Phòng đặc biệt' }).click();
  await expect(page.getByText('IMAX 2D — Ghế Thường (Hàng A – C)')).toBeVisible();
  await expect(page.getByText('145.000 đ').first()).toBeVisible();

  const cinemaSelect = page.locator('select[aria-label="Chọn cụm rạp"]');
  const secondOptionValue = await cinemaSelect.locator('option').nth(1).getAttribute('value');
  if (secondOptionValue) {
    await cinemaSelect.selectOption(secondOptionValue);
    await expect(page).toHaveURL(new RegExp(`/rap-gia-ve/${secondOptionValue}$`));
  }

  // /u22 & /hoi-dap & 404
  await page.goto('/u22');
  await expect(page.getByText('Từ 45.000 đ')).toBeVisible();

  await page.goto('/hoi-dap');
  await page.getByRole('button', { name: 'Thành viên & Stars' }).click();
  const loyaltyQuestion = page.getByRole('button', { name: /Các hạng thành viên Star/ });
  await loyaltyQuestion.click();
  await expect(page.getByText(/tích 3%/)).toBeVisible();

  await page.goto('/khong-ton-tai');
  await expect(page.getByText('404')).toBeVisible();

  // P2-1: Invalid movie slug shows friendly 404 card (not blank/error)
  await page.goto('/dat-ve/phim-khong-ton-tai-xyz');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy bộ phim này' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Xem phim đang chiếu' })).toBeVisible();

  // P2-2: Invalid booking code shows Toast & resets cleanly to Step 1
  await page.goto('/booking?code=GLXKHONGTONTAI99');
  await expect(page.getByTestId('feedback-toast').first()).toContainText(/không tồn tại/);
  await expect(page).toHaveURL(/\/booking$/);

  // P3: Brand title & Footer copyright spacing
  await page.goto('/');
  await expect(page).toHaveTitle(/CINEMAVERSE/);
  await expect(page.locator('footer')).toContainText('© 2026 CINEMAVERSE');

  for (const path of ['/', '/phim-dang-chieu', '/phim-sap-chieu', '/khuyen-mai', '/binh-luan-phim', '/hoi-dap', '/booking']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toHaveCount(1);
  }

  for (const path of ['/booking', '/dat-ve/david', '/rap-gia-ve/galaxy-nguyen-du', '/admin']) {
    const response = await page.request.get(`http://127.0.0.1:8788${path}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('<div id="root">');
  }

  errors.assertClean();
});
