import { useQuery } from '@tanstack/react-query';
import { fetchMovieDetailBySlug, fetchMoviesByTab } from '../api/movieApi';
import type { MovieTab } from './movie.types';

export function useMoviesByTab(tab: MovieTab) {
  return useQuery({
    queryKey: ['movies', tab],
    queryFn: ({ signal }) => fetchMoviesByTab(tab, signal),
  });
}

export function useMovieDetail(slug: string) {
  return useQuery({
    queryKey: ['movie-detail', slug],
    queryFn: ({ signal }) => fetchMovieDetailBySlug(slug, signal),
    enabled: Boolean(slug),
  });
}
