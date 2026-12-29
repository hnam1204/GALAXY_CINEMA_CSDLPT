import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, Play, Star } from 'lucide-react';
import {
  MovieCard,
  TrailerModal,
  useMovieDetail,
  useMoviesByTab,
  type MovieSummary,
} from '@/features/movie-catalog';
import { ShowtimeSelector } from '@/features/showtime';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { formatDateShort } from '@/shared/lib/format';
import { sanitizeHtml } from '@/shared/lib/sanitizeHtml';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { ROUTES } from '@/shared/config/constants';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';

export default function MovieDetailPage() {
  const { slug = 'jumanji-open-world' } = useParams();
  const [trailerMovie, setTrailerMovie] = useState<MovieSummary | null>(null);

  const { data: movie, isLoading, isError, refetch } = useMovieDetail(slug);
  const { data: sidebarMovies = [] } = useMoviesByTab('showing');
  useDocumentMeta(
    movie ? `${movie.name} | Lịch Chiếu & Đặt Vé | Galaxy Cinema` : 'Chi Tiết Phim | Galaxy Cinema',
    movie ? `Xem lịch chiếu, trailer và đặt vé phim ${movie.name} tại Galaxy Cinema.` : 'Thông tin phim tại Galaxy Cinema.',
  );

  if (isLoading) {
    return <QueryLoadingState />;
  }

  if (isError)
    return (
      <QueryErrorState onRetry={() => void refetch()} message="Không thể tải thông tin phim." />
    );

  if (!movie) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <p className="text-lg font-bold">Không tìm thấy phim</p>
        <Link to={ROUTES.home} className="mt-3 inline-block text-sm text-[#034ea2] hover:underline">
          Quay về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="relative h-64 sm:h-80 md:h-[420px] w-full overflow-hidden bg-black">
        <img
          src={movie.imageLandscape || movie.imagePortrait}
          alt={movie.name}
          className="mx-auto h-full w-full max-w-5xl object-cover opacity-85"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-transparent to-black" />
        {movie.trailer && (
          <button
            type="button"
            onClick={() => setTrailerMovie(movie)}
            aria-label="Xem trailer"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 p-4 text-[#f58020] shadow-xl hover:scale-110 transition"
          >
            <Play className="h-8 w-8 fill-[#f58020]" />
          </button>
        )}
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="w-44 sm:w-56 shrink-0 -mt-16 sm:-mt-24 relative z-10 overflow-hidden rounded-lg border-2 border-white shadow-xl aspect-[2/3] bg-neutral-100">
              <img
                src={movie.imagePortrait}
                alt={movie.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-[#333333]">{movie.name}</h1>
                <AgeBadge age={movie.age} />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-[#4a4a4a]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4 text-[#f58020]" /> {movie.duration} Phút
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-[#f58020]" /> {formatDateShort(movie.startDate)}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#333333]">
                  <Star className="h-4 w-4 fill-[#f5c518] text-[#f5c518]" /> {movie.rate.toFixed(1)}{' '}
                  <span className="font-normal text-xs text-neutral-500">
                    ({movie.totalVotes} votes)
                  </span>
                </span>
              </div>

              <div className="space-y-1.5 text-sm pt-2">
                <p>
                  <span className="text-neutral-500">Quốc gia:</span> {movie.country}
                </p>
                <p>
                  <span className="text-neutral-500">Thể loại:</span> {movie.categories.join(', ')}
                </p>
                <p>
                  <span className="text-neutral-500">Đạo diễn:</span>{' '}
                  {movie.directors.map((d) => d.name).join(', ')}
                </p>
                <p>
                  <span className="text-neutral-500">Diễn viên:</span>{' '}
                  {movie.actors.map((a) => a.name).join(', ')}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <SectionHeading title="Nội Dung Phim" className="mb-3" />
            <div
              className="prose prose-sm max-w-none text-[#4a4a4a] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(movie.description) }}
            />
          </div>

          <ShowtimeSelector movieSlug={movie.slug} />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <SectionHeading title="PHIM ĐANG CHIẾU" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-5">
            {sidebarMovies.slice(0, 3).map((item) => (
              <MovieCard key={item.id} movie={item} onPlayTrailer={setTrailerMovie} />
            ))}
          </div>
        </aside>
      </div>

      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </div>
  );
}
