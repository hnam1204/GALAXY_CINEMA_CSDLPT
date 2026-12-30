import { useQuery } from '@tanstack/react-query';
import { fetchMovieDetailBySlug, fetchMoviesByTab, searchMovies } from '../api/movieApi';
import type { MovieTab } from './movie.types';

export function useMoviesByTab(tab: MovieTab) {
  return useQuery({
    queryKey: ['movies', tab],
    queryFn: ({ signal }) => fetchMoviesByTab(tab, signal),
  });
}

export function useSearchMovies(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['movies', 'search', trimmed],
    queryFn: ({ signal }) => searchMovies(trimmed, signal),
    enabled: trimmed.length >= 1,
  });
}

export function useMovieDetail(slug: string) {
  return useQuery({
    queryKey: ['movie-detail', slug],
    queryFn: ({ signal }) => fetchMovieDetailBySlug(slug, signal),
    enabled: Boolean(slug),
  });
}
