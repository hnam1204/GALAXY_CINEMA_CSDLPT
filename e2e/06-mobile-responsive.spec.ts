import { expect, test } from '@playwright/test';
import { attachErrorGuards } from './helpers/testUtils';

test('06 - Mobile viewport (390x844) layout integrity & MobileDrawer', async ({ page }) => {
  const errors = attachErrorGuards(page);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const route of ['/', '/booking', '/rap-gia-ve', '/tai-khoan']) {
    await page.goto(route);
    await page.waitForTimeout(400);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `Horizontal overflow on ${route}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`,
    ).toBeLessThanOrEqual(overflow.innerWidth + 2);
  }

  await page.goto('/');
  await page.locator('button[aria-label="Mở menu"]').click();
  await expect(page.locator('aside').getByText('Phim Đang Chiếu')).toBeVisible();
  await page.locator('button[aria-label="Đóng menu"]').click();
  await expect(page.locator('button[aria-label="Đóng menu"]')).toHaveCount(0);

  errors.assertClean();
});
