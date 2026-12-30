import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/config/constants';
import { useMoviesByTab, type MovieSummary } from '@/features/movie-catalog';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { RatingBadge } from '@/shared/ui/RatingBadge';

interface HeaderMegaMenuProps {
  isOpen: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

function MegaMovieRow({
  title,
  to,
  movies,
  isOpen,
  onSelect,
}: {
  title: string;
  to: string;
  movies: MovieSummary[];
  isOpen: boolean;
  onSelect: () => void;
}) {
  if (movies.length === 0) return null;
  return (
    <div className="space-y-2">
      <Link
        to={to}
        tabIndex={isOpen ? 0 : -1}
        onClick={onSelect}
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#333333] hover:text-[#F58020]"
      >
        <span className="h-3.5 border-l-4 border-[#034EA2]" aria-hidden="true" />
        {title}
      </Link>
      <div className="grid grid-cols-4 gap-3">
        {movies.slice(0, 4).map((movie) => (
          <Link
            key={movie.id}
            to={`${ROUTES.movieDetail}/${movie.slug}`}
            tabIndex={isOpen ? 0 : -1}
            onClick={onSelect}
            className="group/card block"
          >
            <div className="relative h-[142px] w-full overflow-hidden rounded-md bg-neutral-100">
              <SafeImage
                src={movie.imagePortrait}
                alt={movie.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-105"
              />
              <div className="absolute bottom-1 right-1 flex flex-col items-end gap-0.5 scale-90 origin-bottom-right">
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

export function HeaderMegaMenu({ isOpen, onSelect, onMouseEnter, onMouseLeave }: HeaderMegaMenuProps) {
  const { data: showing = [], isLoading: loadShowing } = useMoviesByTab('showing');
  const { data: comingSoon = [], isLoading: loadComing } = useMoviesByTab('comingSoon');
  const { data: imax = [], isLoading: loadImax } = useMoviesByTab('imax');
  const isLoading = (loadShowing || loadComing || loadImax) && showing.length === 0;

  return (
    <div
      role="menu"
      aria-hidden={!isOpen}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`absolute left-1/2 top-full z-50 w-[660px] -translate-x-1/4 pt-3 transition-[opacity,transform] duration-200 ease-out ${
        isOpen
          ? 'pointer-events-auto visible translate-y-0 opacity-100'
          : 'pointer-events-none invisible translate-y-1 opacity-0'
      }`}
    >
      <div className="glx-thin-scroll max-h-[calc(100dvh-120px)] space-y-3.5 overflow-y-auto rounded-[4px] border border-black/5 bg-white p-4 shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        {isLoading ? (
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-[142px] rounded-md glx-skeleton" />
                <div className="h-3 w-3/4 rounded glx-skeleton" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <MegaMovieRow title="Phim đang chiếu" to={ROUTES.showing} movies={showing} isOpen={isOpen} onSelect={onSelect} />
            <MegaMovieRow title="Phim sắp chiếu" to={ROUTES.comingSoon} movies={comingSoon} isOpen={isOpen} onSelect={onSelect} />
            <MegaMovieRow title="Phim IMAX" to={`${ROUTES.showing}?tab=imax`} movies={imax} isOpen={isOpen} onSelect={onSelect} />
          </>
        )}
      </div>
    </div>
  );
}
