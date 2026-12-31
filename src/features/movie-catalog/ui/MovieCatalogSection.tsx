import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, LocateFixed } from 'lucide-react';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';
import type { MovieSummary, MovieTab } from '../model/movie.types';
import { MovieCard } from './MovieCard';
import { TrailerModal } from './TrailerModal';
import { useMoviesByTab } from '../model/useMovieQueries';
import { QueryEmptyState, QueryErrorState } from '@/shared/ui/QueryState';

const TABS: { id: MovieTab; label: string }[] = [
  { id: 'showing', label: 'Đang chiếu' },
  { id: 'comingSoon', label: 'Sắp chiếu' },
  { id: 'imax', label: 'Phim IMAX' },
];

interface MovieCatalogSectionProps {
  limit?: number;
  showMoreButton?: boolean;
  initialTab?: MovieTab;
  headingAs?: 'h1' | 'h2';
}

export function MovieCatalogSection({
  limit = 8,
  showMoreButton = true,
  initialTab = 'showing',
  headingAs = 'h2',
}: MovieCatalogSectionProps) {
  const [tab, setTab] = useState<MovieTab>(initialTab);
  const [region, setRegion] = useState('Toàn quốc');
  const [trailerMovie, setTrailerMovie] = useState<MovieSummary | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const { data = [], isLoading, isError, refetch } = useMoviesByTab(tab);

  const visibleMovies = limit ? data.slice(0, limit) : data;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:py-12">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 md:gap-8">
          <SectionHeading title="PHIM" as={headingAs} />
          <div className="flex items-center gap-5 text-sm md:text-base font-semibold">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative pb-1.5 transition-colors ${
                  tab === t.id
                    ? 'text-[#034ea2] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#034ea2]'
                    : 'text-[#4a4a4a] hover:text-[#034ea2]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRegion((r) => (r === 'Toàn quốc' ? 'TP. Hồ Chí Minh' : 'Toàn quốc'))}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#034ea2] hover:underline"
        >
          <LocateFixed className="h-4 w-4" />
          {region}
        </button>
      </div>

      {isLoading ? (
        <div className="grid min-h-[520px] grid-cols-2 gap-6 lg:grid-cols-4">
          {Array.from({ length: limit || 8 }).map((_, i) => (
            <div key={i} className="flex flex-col">
              <div className="aspect-[2/3] w-full rounded-[10px] glx-skeleton" />
              <div className="mt-2.5 h-[51px] w-4/5 rounded glx-skeleton" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <QueryErrorState onRetry={() => void refetch()} />
      ) : visibleMovies.length === 0 ? (
        <QueryEmptyState message="Không có phim phù hợp với bộ lọc hiện tại." />
      ) : (
        <div className="grid min-h-[520px] grid-cols-2 gap-6 lg:grid-cols-4">
          {visibleMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onPlayTrailer={setTrailerMovie} />
          ))}
        </div>
      )}

      {showMoreButton && (
        <div className="mt-8 flex justify-center">
          <Link
            to={tab === 'comingSoon' ? ROUTES.comingSoon : ROUTES.showing}
            className="inline-flex h-[43px] w-[160px] items-center justify-center gap-1 rounded-[4px] border border-[#FB9440] text-[14px] font-semibold text-[#F26B38] transition hover:bg-[#FB9440] hover:text-white"
          >
            Xem thêm <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </section>
  );
}
