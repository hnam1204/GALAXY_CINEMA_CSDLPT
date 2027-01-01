import { expect, request as pwRequest, type APIRequestContext, type Page } from '@playwright/test';
import { getVnNowDateTime } from './showtimeUtils';
import { sendSepayWebhook } from './paymentUtils';
import { DEFAULT_PASSWORD, readSepaySecret, setupUser } from './testUtils';
import { postHeaders } from './target';

let cachedBuyer: APIRequestContext | null = null;

export async function getMemberBuyerRequest(page: Page): Promise<APIRequestContext> {
  if (cachedBuyer) return cachedBuyer;
  const baseURL = new URL(page.url()).origin;
  const ctx = await pwRequest.newContext({ baseURL });
  const email = `e2e_buyer_${Date.now()}@galaxy.vn`;
  const phone = `09${String(Date.now()).slice(-8)}`;
  setupUser('clear-limits', email);
  const reg = await ctx.post('/api/auth/register', {
    headers: postHeaders,
    data: {
      name: 'E2E Buyer Member', email, phone, password: DEFAULT_PASSWORD,
      confirmPassword: DEFAULT_PASSWORD, gender: 'MALE', birthDate: '1999-01-01', acceptTerms: true,
    },
  });
  expect(reg.status()).toBe(201);
  cachedBuyer = ctx;
  return ctx;
}

export async function disposeMemberBuyerRequest(): Promise<void> {
  if (cachedBuyer) { await cachedBuyer.dispose(); cachedBuyer = null; }
}

export async function createCheckinShowtime(page: Page): Promise<string> {
  const movies = await page.request.get('/api/admin/movies');
  expect(movies.status()).toBe(200);
  const movie = ((await movies.json()) as { data: { id: string; slug: string }[] }).data.find((m) => m.slug === 'david');
  expect(movie).toBeDefined();
  const cinemas = await page.request.get('/api/cinemas');
  expect(cinemas.status()).toBe(200);
  const cinema = ((await cinemas.json()) as { data: { cinemas: { id: string }[] }[] }).data.flatMap((g) => g.cinemas).find((c) => c.id === 'glx-nguyen-du');
  expect(cinema).toBeDefined();
  const rooms = await page.request.get('/api/admin/rooms', { params: { cinemaId: cinema!.id } });
  expect(rooms.status()).toBe(200);
  const room = ((await rooms.json()) as { data: { id: string }[] }).data.find((r) => r.id === 'e2e-checkin');
  expect(room).toBeDefined();

  const { date, time } = getVnNowDateTime(37);
  const data = {
    movieId: movie!.id, cinemaId: cinema!.id, roomId: room!.id,
    showDate: date, showTime: time, format: '2D Phụ Đề',
    basePrice: 75000, vipPrice: 95000, sweetboxPrice: 190000,
  };
  const response = await page.request.post('/api/admin/showtimes', { headers: postHeaders, data });
  expect(response.status()).toBe(201);
  const next = getVnNowDateTime(38);
  const conflict = await page.request.post('/api/admin/showtimes', {
    headers: postHeaders, data: { ...data, showDate: next.date, showTime: next.time },
  });
  expect(conflict.status()).toBe(409);
  expect((await conflict.json()).error.code).toBe('SHOWTIME_CONFLICT');
  return ((await response.json()) as { data: { id: string } }).data.id;
}

export async function bookForCheckin(page: Page, showtimeId: string, seats: string[], adjustment = 0) {
  const buyer = await getMemberBuyerRequest(page);
  const hold = await buyer.post(`/api/showtimes/${showtimeId}/seats/hold`, { headers: postHeaders, data: { seats } });
  expect(hold.status()).toBe(200);
  const { holdToken } = ((await hold.json()) as { data: { holdToken: string } }).data;
  const booking = await buyer.post('/api/bookings', {
    headers: postHeaders, data: { showtimeId, holdToken, seats, combos: [], paymentMethod: 'sepay' },
  });
  expect(booking.status()).toBe(201);
  const { bookingCode, totalAmount } = ((await booking.json()) as { data: { bookingCode: string; totalAmount: number } }).data;
  const result = await sendSepayWebhook({
    txId: Date.now(), bookingCode, amount: totalAmount + adjustment, secret: readSepaySecret(),
  });
  expect(result.status).toBe(200);
  return bookingCode;
}

export async function verifyTicketRefund(page: Page, showtimeId: string) {
  const code = await bookForCheckin(page, showtimeId, ['B1', 'B2'], 10_000);
  await page.reload();
  const card = page.locator('div.adm-subtle.rounded-xl', { hasText: code });
  await expect(card.getByText('Dư tiền')).toBeVisible();
  await card.getByRole('button', { name: 'Hoàn tiền và hủy vé' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(/thu hồi toàn bộ điểm Stars/i);
  await dialog.locator('input[type="text"]').fill('E2E xác nhận hoàn toàn bộ');
  await dialog.getByRole('button', { name: 'Xác nhận hoàn tiền' }).click();
  await expect(page.getByTestId('feedback-toast').first()).toContainText('Đã ghi nhận hoàn tiền và hủy vé');
  await expect(card).toHaveCount(0);
  const detail = await page.request.get(`/api/bookings/${code}`);
  expect(detail.status()).toBe(200);
  const ticket = ((await detail.json()) as { data: { status: string; seats: string[]; qrToken: string | null } }).data;
  expect(ticket.status).toBe('REFUNDED');
  expect(ticket.seats.sort()).toEqual(['B1', 'B2']);
  expect(ticket.qrToken === null).toBe(true);
}
