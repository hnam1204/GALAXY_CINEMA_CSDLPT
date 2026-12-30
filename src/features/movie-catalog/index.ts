export { MovieCatalogSection } from './ui/MovieCatalogSection';
export { MovieCard } from './ui/MovieCard';
export { TrailerModal } from './ui/TrailerModal';
export { fetchMovieDetailBySlug, fetchMoviesByTab, searchMovies } from './api/movieApi';
export { useMovieDetail, useMoviesByTab, useSearchMovies } from './model/useMovieQueries';
export type { Movie, MovieDetail, MovieSummary, MovieTab } from './model/movie.types';
