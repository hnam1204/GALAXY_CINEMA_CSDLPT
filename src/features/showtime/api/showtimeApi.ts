import type { Showtime, ShowtimeDate, ShowtimeQuery } from '../model/showtime.types';
import { httpClient } from '@/shared/api/httpClient';

export const SHOWTIME_DATES: ShowtimeDate[] = [
  { id: '2026-12-29', label: 'Hôm Nay', sub: '29/12' },
  { id: '2026-12-30', label: 'Thứ Tư', sub: '30/12' },
  { id: '2026-12-31', label: 'Thứ Năm', sub: '31/12' },
  { id: '2027-01-01', label: 'Thứ Sáu', sub: '01/01' },
];

export const SHOWTIME_FORMATS = [
  { label: '2D Phụ Đề', times: ['10:15', '13:30', '16:45', '19:30', '22:00'] },
  { label: 'DOLBY VISION + ATMOS 2D Phụ Đề', times: ['18:00', '20:45'] },
  { label: 'VIP - LAGOM 2D Phụ Đề', times: ['19:15', '21:30'] },
];

export const QUICK_BOOKING_TIMES = [
  { value: '10:30', label: '10:30 - 2D Phụ Đề' },
  { value: '14:15', label: '14:15 - 2D Phụ Đề' },
  { value: '18:45', label: '18:45 - IMAX Laser' },
  { value: '21:10', label: '21:10 - 2D Lồng Tiếng' },
];

export async function fetchShowtimes(query: ShowtimeQuery = {}, signal?: AbortSignal): Promise<Showtime[]> {
  const params = new URLSearchParams();
  if (query.movieSlug) params.set('movieSlug', query.movieSlug);
  if (query.cinemaId) params.set('cinemaId', query.cinemaId);
  if (query.date) params.set('date', query.date);
  if (query.region) params.set('region', query.region);
  const suffix = params.toString();
  return httpClient<Showtime[]>(`/api/showtimes${suffix ? `?${suffix}` : ''}`, { signal });
}
