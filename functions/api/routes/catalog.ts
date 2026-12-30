import { z } from 'zod';
import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { failure, success, ApiError } from '../lib/response';
import { listCinemaGroups } from '../repositories/cinemaRepository';
import { findMovieBySlug, listMovies, searchMovies } from '../repositories/movieRepository';
import { listShowtimes } from '../repositories/showtimeRepository';

const movieTab = z.enum(['showing', 'comingSoon', 'imax']).optional();
const showtimeQuery = z.object({ movieSlug: z.string().optional(), cinemaId: z.string().optional(), date: z.string().optional(), region: z.string().optional() });

export function registerCatalogRoutes(app: Hono<AppEnv>) {
  app.get('/movies', async (context) => {
    const q = context.req.query('q')?.trim();
    if (q && q.length >= 1) {
      return success(context, await searchMovies(context.env.DB, q));
    }
    const parsed = movieTab.safeParse(context.req.query('tab'));
    if (!parsed.success && context.req.query('tab')) return failure(context, new ApiError(400, 'INVALID_TAB', 'tab phải là showing, comingSoon hoặc imax'));
    return success(context, await listMovies(context.env.DB, parsed.success ? parsed.data : undefined));
  });
  app.get('/movies/:slug', async (context) => {
    const movie = await findMovieBySlug(context.env.DB, context.req.param('slug'));
    if (!movie) return failure(context, new ApiError(404, 'MOVIE_NOT_FOUND', 'Không tìm thấy phim'));
    return success(context, movie);
  });
  app.get('/cinemas', async (context) => success(context, await listCinemaGroups(context.env.DB)));
  app.get('/showtimes', async (context) => {
    const query = showtimeQuery.safeParse(context.req.query());
    if (!query.success) return failure(context, new ApiError(400, 'INVALID_QUERY', 'Tham số suất chiếu không hợp lệ'));
    return success(context, await listShowtimes(context.env.DB, query.data));
  });
}
