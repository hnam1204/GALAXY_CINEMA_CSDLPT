import { useQuery } from '@tanstack/react-query';
import { fetchCinemaGroups } from '../api/cinemaApi';
import { fetchShowtimes } from '../api/showtimeApi';
import type { ShowtimeQuery } from './showtime.types';

export function useCinemaGroups() {
  return useQuery({
    queryKey: ['cinemas'],
    queryFn: ({ signal }) => fetchCinemaGroups(signal),
  });
}

export function useShowtimes(query: ShowtimeQuery) {
  return useQuery({
    queryKey: ['showtimes', query],
    queryFn: ({ signal }) => fetchShowtimes(query, signal),
    enabled: Boolean(query.movieSlug || query.cinemaId || query.date || query.region),
  });
}
