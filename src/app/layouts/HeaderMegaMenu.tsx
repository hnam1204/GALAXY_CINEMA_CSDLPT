import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/config/constants';
import { useMoviesByTab, type MovieSummary } from '@/features/movie-catalog';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { RatingBadge } from '@/shared/ui/RatingBadge';

function MegaMovieRow({ title, to, movies }: { title: string; to: string; movies: MovieSummary[] }) {
  if (movies.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <Link to={to} className="inline-flex items-center gap-2 text-sm font-bold text-[#333333] hover:text-[#F58020]">
        <span className="h-4 border-l-4 border-[#034EA2]" aria-hidden="true" />
        {title}
      </Link>
      <div className="grid grid-cols-4 gap-3">
        {movies.slice(0, 4).map((movie) => (
          <Link key={movie.id} to={`${ROUTES.movieDetail}/${movie.slug}`} className="group/card block">
            <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-neutral-100">
              <img
                src={movie.imagePortrait}
                alt={movie.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-105"
              />
              <div className="absolute bottom-1.5 right-1.5 flex flex-col items-end gap-1">
                <RatingBadge rate={movie.rate} />
                <AgeBadge age={movie.age} />
              </div>
            </div>
            <p className="mt-1 line-clamp-1 text-xs font-semibold text-[#333333] group-hover/card:text-[#F58020]">
              {movie.name}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HeaderMegaMenu() {
  const { data: showing = [] } = useMoviesByTab('showing');
  const { data: comingSoon = [] } = useMoviesByTab('comingSoon');
  const { data: imax = [] } = useMoviesByTab('imax');

  return (
    <div
      role="menu"
      className="pointer-events-none invisible absolute left-0 top-full z-50 w-[720px] -translate-x-1/4 translate-y-2 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
    >
      <div className="max-h-[calc(100vh-130px)] space-y-5 overflow-y-auto rounded-[4px] border border-black/5 bg-white p-5 shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        <MegaMovieRow title="Phim đang chiếu" to={ROUTES.showing} movies={showing} />
        <MegaMovieRow title="Phim sắp chiếu" to={ROUTES.comingSoon} movies={comingSoon} />
        <MegaMovieRow title="Phim IMAX" to={`${ROUTES.showing}?tab=imax`} movies={imax} />
      </div>
    </div>
  );
}
