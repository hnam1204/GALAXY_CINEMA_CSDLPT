import { SafeImage } from '@/shared/ui/SafeImage';
import { ApiError } from '@/shared/api/httpClient';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { QueryErrorState } from '@/shared/ui/QueryState';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, Film, Play, Star } from 'lucide-react';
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
export default function MovieDetailPage() {
  const { slug = 'jumanji-open-world' } = useParams();
  const [trailerMovie, setTrailerMovie] = useState<MovieSummary | null>(null);

  const { data: movie, isLoading, error, refetch } = useMovieDetail(slug);
  const { data: sidebarMovies = [] } = useMoviesByTab('showing');
  useDocumentMeta(
    movie ? `${movie.name} | Lịch Chiếu & Đặt Vé | CINEMAVERSE` : 'Chi Tiết Phim | CINEMAVERSE',
    movie ? `Xem lịch chiếu, trailer và đặt vé phim ${movie.name} tại CINEMAVERSE.` : 'Thông tin phim tại CINEMAVERSE.',
  );

  if (isLoading) {
    return <div className="min-h-[1200px]"><div className="h-[500px] glx-skeleton" /><div className="mx-auto mt-8 h-[600px] max-w-7xl rounded glx-skeleton" /></div>;
  }

  if (error && !(error instanceof ApiError && error.status === 404)) {
    return <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={refetch} />;
  }
  if (error || !movie) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-8 shadow-xs">
          <Film className="mx-auto h-10 w-10 text-[#F58020]" />
          <h1 className="text-xl font-extrabold text-[#333333]">Không tìm thấy bộ phim này</h1>
          <p className="text-sm text-neutral-500">Bộ phim có thể đã ngừng chiếu hoặc đường dẫn không chính xác.</p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to={ROUTES.showing} className="rounded bg-[#F58020] px-4 py-2 text-sm font-bold text-white hover:bg-[#df6d12]">
              Xem phim đang chiếu
            </Link>
            <Link to={ROUTES.home} className="rounded border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-neutral-50">
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[1200px]">
      <div className="relative h-64 w-full overflow-hidden bg-black sm:h-80 md:h-[460px] lg:h-[500px]">
        <SafeImage
          kind="banner"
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
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#F58020] shadow-xl transition hover:scale-110"
          >
            <Play className="h-7 w-7 translate-x-0.5 fill-[#F58020]" />
          </button>
        )}
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="relative z-10 -mt-16 aspect-[2/3] w-[220px] shrink-0 overflow-hidden rounded-[4px] border-[1.6px] border-white bg-neutral-100 drop-shadow-2xl md:mt-0 md:w-[281px] md:-translate-y-16">
              <SafeImage
                src={movie.imagePortrait}
                alt={movie.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-bold text-[#333333] md:text-[28px]">{movie.name}</h1>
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
                    ({movie.totalVotes} lượt đánh giá)
                  </span>
                </span>
              </div>

              <div className="space-y-1.5 pt-2 text-sm">
                <p><span className="text-neutral-500">Quốc gia:</span> {movie.country}</p>
                <p><span className="text-neutral-500">Thể loại:</span> {movie.categories.join(', ')}</p>
                <p><span className="text-neutral-500">Đạo diễn:</span> {movie.directors.map((d) => d.name).join(', ')}</p>
                <p><span className="text-neutral-500">Diễn viên:</span> {movie.actors.map((a) => a.name).join(', ')}</p>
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
