import type { Page } from '@playwright/test';

export interface BookableShowtimeInfo {
  id: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
}

export async function findBookableShowtime(page: Page, skip = 0, requireRowI = false): Promise<BookableShowtimeInfo> {
  const dates = Array.from({ length: 7 }, (_, offset) => new Date(Date.now() + 7 * 60 * 60 * 1000 + offset * 86400000).toISOString().slice(0, 10));
  const responses = [await page.request.get('/api/showtimes')];
  for (const date of dates.slice(1)) responses.push(await page.request.get(`/api/showtimes?date=${date}`));
  const rows = await Promise.all(responses.map(async (response) => {
    const json = (await response.json()) as { data: (BookableShowtimeInfo & { isBookable?: boolean })[] };
    return json.data || [];
  }));
  const list = rows.flat().filter((showtime) => showtime.isBookable !== false);
  if (requireRowI) {
    for (const candidate of list) {
      const seatRes = await page.request.get(`/api/showtimes/${encodeURIComponent(candidate.id)}/seats`);
      const seatJson = (await seatRes.json()) as { data?: { rows?: string[] } };
      if (seatJson.data?.rows?.includes('I')) return candidate;
    }
  }
  const picked = list[skip] ?? list[0];
  if (!picked) throw new Error('No bookable showtime found in local D1');
  return picked;
}
