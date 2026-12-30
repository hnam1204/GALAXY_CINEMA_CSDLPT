import type { Showtime, ShowtimeDate, ShowtimeQuery } from '../model/showtime.types';
import { httpClient } from '@/shared/api/httpClient';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';

export const SHOWTIME_DATES: ShowtimeDate[] = getUpcomingVnDates(7).map((date) => {
  const [, month, day] = date.value.split('-');
  return { id: date.value, label: date.label.replace(/ \d{2}\/\d{2}$/, ''), sub: `${day}/${month}` };
});

export const SHOWTIME_FORMATS = [
  { label: '2D Phụ Đề', times: ['10:15', '13:30', '16:45', '19:30', '22:00'] },
  { label: 'DOLBY VISION + ATMOS 2D Phụ Đề', times: ['18:00', '20:45'] },
  { label: 'VIP - LAGOM 2D Phụ Đề', times: ['19:15', '21:30'] },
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
