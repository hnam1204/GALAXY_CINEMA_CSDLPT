import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/config/constants';
import { useMoviesByTab } from '@/features/movie-catalog';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { RatingBadge } from '@/shared/ui/RatingBadge';

export function HeaderMegaMenu() {
  const { data: previewShowing = [] } = useMoviesByTab('showing');

  return (
    <div className="invisible opacity-0 translate-y-2 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 ease-in-out absolute left-0 top-full pt-2 z-50 w-[720px] -translate-x-1/4">
      <div className="rounded-md border border-neutral-100 bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center gap-6 border-b border-neutral-100 pb-3 text-sm font-semibold">
          <Link to={ROUTES.showing} className="text-[#034ea2] hover:text-[#f58020]">
            Phim đang chiếu
          </Link>
          <Link to={ROUTES.comingSoon} className="text-[#4a4a4a] hover:text-[#f58020]">
            Phim sắp chiếu
          </Link>
          <Link to={`${ROUTES.showing}?tab=imax`} className="text-[#4a4a4a] hover:text-[#f58020]">
            Phim IMAX
          </Link>
        </div>

        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-500">
          Phim nổi bật tuần này
        </p>
        <div className="grid grid-cols-4 gap-3.5">
          {previewShowing.map((movie) => (
            <Link
              key={movie.id}
              to={`${ROUTES.movieDetail}/${movie.slug}`}
              className="group/card block"
            >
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
              <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-[#333333] group-hover/card:text-[#f58020]">
                {movie.name}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
