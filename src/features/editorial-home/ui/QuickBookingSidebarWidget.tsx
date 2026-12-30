import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { useQuickBooking } from '@/features/quick-booking';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { RatingBadge } from '@/shared/ui/RatingBadge';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';

export function QuickBookingSidebarWidget() {
  const qb = useQuickBooking();
  const showing = qb.movies;

  return (
    <aside className="space-y-8">
      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white shadow-xs">
        <div className="bg-[#034ea2] px-4 py-3 text-center text-sm font-bold uppercase text-white">
          Mua Vé Nhanh
        </div>
        <div className="space-y-3 p-4">
          <select
            value={qb.movieSlug}
            onChange={(e) => qb.handleSelectMovie(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-xs font-medium outline-none focus:border-[#034ea2]"
          >
            <option value="">Chọn phim</option>
            {showing.map((movie) => (
              <option key={movie.id} value={movie.slug}>
                {movie.name}
              </option>
            ))}
          </select>
          <select
            value={qb.cinemaId}
            disabled={!qb.movieSlug}
            onChange={(e) => qb.handleSelectCinema(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-xs font-medium outline-none disabled:bg-neutral-100"
          >
            <option value="">Chọn rạp</option>
            {qb.cinemas.map((cinema) => (
              <option key={cinema.id} value={cinema.id}>
                {cinema.name}
              </option>
            ))}
          </select>
          <select
            value={qb.date}
            disabled={!qb.cinemaId}
            onChange={(e) => qb.handleSelectDate(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-xs font-medium outline-none disabled:bg-neutral-100"
          >
            <option value="">Chọn ngày</option>
            {qb.dates.map((date) => (
              <option key={date.value} value={date.value}>
                {date.label}
              </option>
            ))}
          </select>
          <select
            value={qb.time}
            disabled={!qb.date}
            onChange={(e) => qb.setTime(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-xs font-medium outline-none disabled:bg-neutral-100"
          >
            <option value="">Chọn suất</option>
            {qb.times.map((time) => (
              <option key={time.value} value={time.value}>
                {time.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!qb.canSubmit}
            onClick={qb.submit}
            className="w-full rounded bg-[#f58020] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            Mua vé nhanh
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <SectionHeading title="PHIM ĐANG CHIẾU" />
        <div className="space-y-4">
          {showing.slice(0, 3).map((movie) => (
            <Link key={movie.id} to={`${ROUTES.movieDetail}/${movie.slug}`} className="group block">
              <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-neutral-100">
                <SafeImage
                  src={movie.imagePortrait}
                  alt={movie.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                  <RatingBadge rate={movie.rate} />
                  <AgeBadge age={movie.age} />
                </div>
              </div>
              <p className="mt-2 text-sm font-bold text-[#333333] group-hover:text-[#034ea2] line-clamp-1">
                {movie.name}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
