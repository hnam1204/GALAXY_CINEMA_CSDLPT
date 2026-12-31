import { expect } from '@playwright/test';
import { test } from './helpers/browser';

test.use({ hasTouch: true });

test('06 - Tablet (768x1024) & Mobile (390x844) touch layout, drawer scroll-lock & exclusive accordion', async ({
  page,
}) => {
  const routes = ['/', '/booking', '/rap-gia-ve', '/rap-gia-ve/premium-hall', '/u22', '/hoi-dap', '/tai-khoan'];

  // 1. Check 0px horizontal overflow on both 768x1024 and 390x844
  for (const vp of [{ width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Overflow on ${route} at ${vp.width}x${vp.height}: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
      ).toBeLessThanOrEqual(overflow.innerWidth);
    }
  }

  // 2. Tablet 768x1024: Drawer width = 346px + body scroll lock + Escape close
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await page.locator('button[aria-label="Mở menu"]').tap();
  const drawer = page.locator('aside[data-side="right"]');
  await expect(drawer).toHaveAttribute('data-open', 'true');
  await drawer.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => undefined));
  const tabletBox = await drawer.boundingBox();
  expect(Math.round(tabletBox!.width)).toBe(346);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');

  // 3. Mobile 390x844: Top bar Login, QuickBookingBar hidden, Drawer 287px & Exclusive Accordion
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('header').getByRole('button', { name: 'Đăng Nhập' })).toBeVisible();
  await expect(page.getByTestId('quick-booking-bar')).toBeHidden();

  await page.locator('button[aria-label="Mở menu"]').tap();
  await expect(drawer).toHaveAttribute('data-open', 'true');
  await drawer.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => undefined));
  const mobileBox = await drawer.boundingBox();
  expect(Math.round(mobileBox!.width)).toBe(287);
  expect(Math.abs(mobileBox!.x + mobileBox!.width - 390)).toBeLessThanOrEqual(2);

  // Exclusive accordion: open Phim -> open Góc Điện Ảnh -> Phim auto-closes
  const phimBtn = drawer.getByRole('button', { name: 'Phim' });
  const cornerBtn = drawer.getByRole('button', { name: 'Góc Điện Ảnh' });
  await phimBtn.tap();
  await expect(phimBtn).toHaveAttribute('aria-expanded', 'true');
  await cornerBtn.tap();
  await expect(cornerBtn).toHaveAttribute('aria-expanded', 'true');
  await expect(phimBtn).toHaveAttribute('aria-expanded', 'false');

  await page.locator('button[aria-label="Đóng menu"]').tap();
  await expect(drawer).toHaveCount(0);

  // 3b. Mobile AuthModal: close button >= 40x40, z-index 80, error clears on close + reopen
  await page.locator('header').getByRole('button', { name: 'Đăng Nhập' }).tap();
  const authDialog = page.locator('[role="dialog"]');
  await expect(authDialog).toBeVisible();
  expect(await authDialog.evaluate((el) => getComputedStyle(el).zIndex)).toBe('80');
  const closeBox = await authDialog.locator('button[aria-label="Đóng"]').boundingBox();
  expect(closeBox!.width).toBeGreaterThanOrEqual(40);
  expect(closeBox!.height).toBeGreaterThanOrEqual(40);
  await authDialog.locator('input[type="email"]').fill('short@test.vn');
  await authDialog.locator('input[type="password"]').fill('123');
  await authDialog.locator('button[type="submit"]').click();
  await expect(authDialog.locator('.text-red-600')).toBeVisible();
  await authDialog.locator('button[aria-label="Đóng"]').tap();
  await expect(authDialog).toHaveCount(0);
  await page.locator('header').getByRole('button', { name: 'Đăng Nhập' }).tap();
  await expect(authDialog).toBeVisible();
  await expect(authDialog.locator('.text-red-600')).toHaveCount(0);
  await authDialog.locator('button[aria-label="Đóng"]').tap();
  await expect(authDialog).toHaveCount(0);

  // 4. Touch tap toggle on UserMenuDropdown (mocked logged-in user)
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        error: null,
        data: { user: {
          id: 'u-touch', name: 'Nguyễn Hải Nam 12345', email: 'touch@galaxy.vn', phone: '0901234567',
          gender: 'MALE', birthDate: '1999-01-01', role: 'MEMBER', tier: 'Star', stars: 20,
          annualSpend: 0, earnRate: 0.03, nextTierSpend: 2000000, starsExpiresAt: `${new Date().getFullYear()}-12-31 17:00:00`,
        } },
      }),
    }),
  );
  await page.goto('/');
  const userBtn = page.locator('header button[aria-haspopup="menu"]');
  await expect(userBtn).toBeVisible();
  await userBtn.tap();
  await expect(userBtn).toHaveAttribute('aria-expanded', 'true');
  await userBtn.tap();
  await expect(userBtn).toHaveAttribute('aria-expanded', 'false');

  await page.goto('/booking');
  await expect(page.getByText('Bước 1/5')).toBeVisible();
  const bookingOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(bookingOverflow).toBe(true);
});
