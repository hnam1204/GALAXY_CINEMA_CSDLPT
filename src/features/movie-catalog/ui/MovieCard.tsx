import { SafeImage } from '@/shared/ui/SafeImage';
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
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[10px] border-[1.6px] border-white bg-neutral-100 shadow-sm">
        <SafeImage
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
            className="inline-flex h-[40px] w-[120px] items-center justify-center gap-1.5 rounded-[4px] bg-[#F26B38] text-[14px] font-bold text-white shadow transition-colors duration-200 hover:bg-[#FB9440]"
          >
            <Ticket className="h-4 w-4" />
            Mua vé
          </Link>
          {movie.trailer && (
            <button
              type="button"
              onClick={() => onPlayTrailer(movie)}
              className="inline-flex h-[40px] w-[120px] items-center justify-center gap-1.5 rounded-[4px] border border-white bg-transparent text-[14px] font-semibold text-white transition-colors duration-200 hover:border-transparent hover:bg-[#FB9440]/80"
            >
              <Play className="h-4 w-4 fill-white" />
              Trailer
            </button>
          )}
        </div>
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-[25.6px] text-[#333333] transition-colors group-hover:text-[#034EA2]">
        <Link to={`${ROUTES.movieDetail}/${movie.slug}`}>{movie.name}</Link>
      </h3>
    </article>
  );
}
