import { expect, type Page } from '@playwright/test';

interface BookableShowtimeInfo {
  id: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
  isBookable: boolean;
}

export function getVnNowDateTime(offsetMinutes: number) {
  const dateTime = new Date(Date.now() + (7 * 60 + offsetMinutes) * 60_000).toISOString();
  return { date: dateTime.slice(0, 10), time: dateTime.slice(11, 16) };
}

export async function findBookableShowtime(page: Page, index: number) {
  const date = getVnNowDateTime(24 * 60).date;
  const response = await page.request.get(`/api/showtimes?date=${date}&movieSlug=david&cinemaId=glx-nguyen-du`);
  expect(response.status()).toBe(200);
  const { data } = await response.json() as { data: BookableShowtimeInfo[] };
  const result = data.filter((row) => row.isBookable && row.id.startsWith('e2e-hcm-'))[index];
  if (!result) throw new Error('Missing E2E showtime fixture');
  return result;
}

export async function quickBook(page: Page, st: BookableShowtimeInfo) {
  const movie = page.getByLabel('Chọn Phim', { exact: true });
  await expect(movie.locator('option')).not.toHaveCount(1);
  await movie.selectOption(st.movieSlug);
  for (const [field, value] of [['Rạp', st.cinemaId], ['Ngày', st.date], ['Suất', st.time]]) {
    const select = page.locator(`select[aria-label="Chọn ${field}"]`);
    await expect(select).toBeEnabled();
    await select.selectOption(value);
  }
  await page.getByRole('button', { name: 'Mua vé nhanh' }).click();
  await expect(page).toHaveURL(/\/booking\?.*showtimeId=.+step=2/);
  expect(new URL(page.url()).searchParams.get('showtimeId')).toBe(st.id);
  await expect(page.getByText('Màn hình')).toBeVisible();
}
