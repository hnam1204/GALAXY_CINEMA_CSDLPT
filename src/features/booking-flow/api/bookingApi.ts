import { httpClient } from '@/shared/api/httpClient';

export interface ShowtimeSeatsResponse {
  showtimeId: string;
  rows: string[];
  cols: number[];
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
  soldSeats: string[];
  heldSeats: string[];
  myHeldSeats: string[];
}

export interface HoldSeatsResponse {
  holdToken: string;
  expiresAt: string;
  seats: string[];
}

export interface BookingQuotePayload {
  showtimeId: string;
  seats: string[];
  combos: { comboId: string; quantity: number }[];
  voucherCode?: string;
  useStars?: number;
}

export interface BookingQuoteResponse {
  seatTotal: number;
  comboTotal: number;
  subtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  starsUsed: number;
  starsDiscount: number;
  totalAmount: number;
}

export interface PendingBookingResponse {
  bookingCode: string;
  status: string;
  totalAmount: number;
  expiresAt: string;
  payment: {
    bankCode: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
    qrImageUrl: string;
  };
}

export interface BookingStatusResponse {
  bookingCode: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';
  expiresAt: string | null;
  qrToken: string | null;
}

export interface BookingDetailResponse {
  bookingCode: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  combos: string[];
  totalAmount: number;
  status: string;
  qrToken: string | null;
  createdAt: string;
}

export function fetchShowtimeSeats(showtimeId: string, holdToken?: string) {
  const qs = holdToken ? `?holdToken=${encodeURIComponent(holdToken)}` : '';
  return httpClient<ShowtimeSeatsResponse>(`/api/showtimes/${encodeURIComponent(showtimeId)}/seats${qs}`);
}

export function holdSeatsRequest(showtimeId: string, seats: string[], holdToken?: string) {
  return httpClient<HoldSeatsResponse>(`/api/showtimes/${encodeURIComponent(showtimeId)}/seats/hold`, {
    method: 'POST',
    json: { seats, ...(holdToken ? { holdToken } : {}) },
  });
}

export function releaseSeatsRequest(showtimeId: string, holdToken: string) {
  return httpClient<{ released: boolean }>(`/api/showtimes/${encodeURIComponent(showtimeId)}/seats/hold`, {
    method: 'DELETE',
    json: { holdToken },
  });
}

export function quoteBookingRequest(payload: BookingQuotePayload) {
  return httpClient<BookingQuoteResponse>('/api/bookings/quote', { method: 'POST', json: payload });
}

export function createBookingRequest(
  payload: BookingQuotePayload & { holdToken: string; paymentMethod: string },
) {
  return httpClient<PendingBookingResponse>('/api/bookings', { method: 'POST', json: payload });
}

export function fetchBookingStatus(bookingCode: string) {
  return httpClient<BookingStatusResponse>(`/api/bookings/${encodeURIComponent(bookingCode)}/status`);
}

export function fetchBookingDetail(bookingCode: string) {
  return httpClient<BookingDetailResponse>(`/api/bookings/${encodeURIComponent(bookingCode)}`);
}
