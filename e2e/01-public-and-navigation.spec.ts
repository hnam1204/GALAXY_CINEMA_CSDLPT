import { expect } from '@playwright/test';
import { expectRejection, test } from './helpers/browser';
import { verifyHomeAndHeader } from './helpers/homeAndHeader';

test('01 - Public pages, Header dropdowns, Premium Hall, Search 0-shift, Active state & 404', async ({
  page,
}) => {
  const nav = await verifyHomeAndHeader(page);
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
  const halls = page.locator('main img');
  await expect(halls).not.toHaveCount(0);
  for (const image of await halls.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }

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
  await expectRejection(page, 'GET', '/api/movies/phim-khong-ton-tai-xyz', 404, () =>
    page.goto('/dat-ve/phim-khong-ton-tai-xyz'));
  await expect(page.getByRole('heading', { name: 'Không tìm thấy bộ phim này' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Xem phim đang chiếu' })).toBeVisible();

  // P2-2: Invalid booking code shows Toast & resets cleanly to Step 1
  await expectRejection(page, 'GET', '/api/bookings/GLXKHONGTONTAI99', 401, () =>
    page.goto('/booking?code=GLXKHONGTONTAI99'));
  await expect(page.getByTestId('feedback-toast').first()).toContainText(/đăng nhập|không tồn tại/i);
  await expect(page).toHaveURL(/\/booking$/);

  // P3: Brand title & Footer copyright spacing
  await page.goto('/');
  await expect(page).toHaveTitle(/CINEMAVERSE/);
  await expect(page.locator('footer')).toContainText(`© ${new Date().getFullYear()} CINEMAVERSE`);

  for (const path of ['/', '/phim-dang-chieu', '/phim-sap-chieu', '/khuyen-mai', '/binh-luan-phim', '/hoi-dap', '/booking']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toHaveCount(1);
  }

  for (const path of ['/booking', '/dat-ve/david', '/rap-gia-ve/galaxy-nguyen-du', '/admin']) {
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('<div id="root">');
  }
});
