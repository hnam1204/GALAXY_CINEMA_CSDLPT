import { httpClient } from '@/shared/api/httpClient';
import type {
  BookingDetailResponse,
  BookingQuotePayload,
  BookingQuoteResponse,
  BookingStatusResponse,
  HoldSeatsResponse,
  PendingBookingResponse,
  ShowtimeSeatsResponse,
} from './bookingApiTypes';

export type {
  BookingDetailResponse,
  BookingQuotePayload,
  BookingQuoteResponse,
  BookingStatusResponse,
  HoldSeatsResponse,
  PendingBookingResponse,
  ShowtimeSeatsResponse,
} from './bookingApiTypes';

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

export function createBookingRequest(payload: BookingQuotePayload & { holdToken: string; paymentMethod: string }) {
  return httpClient<PendingBookingResponse>('/api/bookings', { method: 'POST', json: payload });
}

export function fetchBookingStatus(bookingCode: string) {
  return httpClient<BookingStatusResponse>(`/api/bookings/${encodeURIComponent(bookingCode)}/status`);
}

export function fetchBookingDetail(bookingCode: string) {
  return httpClient<BookingDetailResponse>(`/api/bookings/${encodeURIComponent(bookingCode)}`);
}

export function cancelBookingRequest(bookingCode: string) {
  return httpClient<{ bookingCode: string; status: 'CANCELLED' }>(
    `/api/bookings/${encodeURIComponent(bookingCode)}/cancel`,
    { method: 'POST' },
  );
}
