import { httpClient } from '@/shared/api/httpClient';
import type { CinemaGroup } from '../model/showtime.types';

export async function fetchCinemaGroups(signal?: AbortSignal): Promise<CinemaGroup[]> {
  return httpClient<CinemaGroup[]>('/api/cinemas', { signal });
}
