import { Link } from 'react-router-dom';
import { Play, Ticket } from 'lucide-react';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { RatingBadge } from '@/shared/ui/RatingBadge';
import { ROUTES } from '@/shared/config/constants';
import type { MovieSummary } from '../model/movie.types';

interface MovieCardProps {
  movie: MovieSummary;
  onPlayTrailer: (movie: MovieSummary) => void;
}

export function MovieCard({ movie, onPlayTrailer }: MovieCardProps) {
  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-neutral-100 shadow-sm">
        <img
          src={movie.imagePortrait}
          alt={movie.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
        />

        <div className="pointer-events-none absolute bottom-2 right-2 flex flex-col items-end gap-1.5">
          <RatingBadge rate={movie.rate} />
          <AgeBadge age={movie.age} />
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 opacity-0 transition-opacity duration-300 ease-in-out group-hover:opacity-100">
          <Link
            to={`${ROUTES.movieDetail}/${movie.slug}`}
            className="inline-flex w-[120px] h-[40px] items-center justify-center gap-1.5 rounded bg-[#f26b38] text-sm font-bold text-white shadow transition-colors duration-200 hover:bg-[#fb9440]"
          >
            <Ticket className="h-4 w-4" />
            Mua vé
          </Link>
          {movie.trailer && (
            <button
              type="button"
              onClick={() => onPlayTrailer(movie)}
              className="inline-flex w-[120px] h-[40px] items-center justify-center gap-1.5 rounded border border-white bg-transparent text-sm font-semibold text-white transition-all duration-200 hover:bg-[#fb9440]/85 hover:border-transparent"
            >
              <Play className="h-4 w-4 fill-white" />
              Trailer
            </button>
          )}
        </div>
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-[15px] font-bold text-[#333333] group-hover:text-[#034ea2] transition-colors">
        <Link to={`${ROUTES.movieDetail}/${movie.slug}`}>{movie.name}</Link>
      </h3>
    </article>
  );
}
