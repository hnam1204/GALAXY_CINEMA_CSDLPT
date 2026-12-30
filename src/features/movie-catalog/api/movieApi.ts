import { httpClient } from '@/shared/api/httpClient';
import type { MovieDetail, MovieSummary, MovieTab } from '../model/movie.types';

export async function fetchMoviesByTab(tab: MovieTab, signal?: AbortSignal): Promise<MovieSummary[]> {
  return httpClient<MovieSummary[]>(`/api/movies?tab=${encodeURIComponent(tab)}`, { signal });
}

export async function searchMovies(query: string, signal?: AbortSignal): Promise<MovieSummary[]> {
  return httpClient<MovieSummary[]>(`/api/movies?q=${encodeURIComponent(query.trim())}`, { signal });
}

export async function fetchMovieDetailBySlug(slug: string, signal?: AbortSignal): Promise<MovieDetail> {
  return httpClient<MovieDetail>(`/api/movies/${encodeURIComponent(slug)}`, { signal });
}
