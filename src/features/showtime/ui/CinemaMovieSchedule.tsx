import { Link } from 'react-router-dom';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { ROUTES } from '@/shared/config/constants';
import { SHOWTIME_DATES } from '../api/showtimeApi';
import { useShowtimes } from '../model/useShowtimeData';
import type { Cinema } from '../model/showtime.types';
import type { MovieSummary } from '@/features/movie-catalog';

interface CinemaMovieScheduleProps {
  cinema: Cinema;
  movies: MovieSummary[];
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export function CinemaMovieSchedule({
  cinema,
  movies,
  selectedDate,
  onDateChange,
}: CinemaMovieScheduleProps) {
  const { data: showtimes = [] } = useShowtimes({ cinemaId: cinema.id, date: selectedDate });
  const times = [...new Set(showtimes.map((showtime) => showtime.time))];
  return (
    <section>
      <h2 className="mb-4 text-base font-extrabold text-[#333333]">PHIM TẠI {cinema.name}</h2>
      <div className="mb-6 flex gap-2 overflow-x-auto no-scrollbar border-b border-neutral-200 pb-3">
        {SHOWTIME_DATES.map((date) => (
          <button
            key={date.id}
            type="button"
            onClick={() => onDateChange(date.id)}
            className={`shrink-0 rounded px-4 py-2 text-xs font-bold ${selectedDate === date.id ? 'bg-[#034ea2] text-white' : 'text-[#4a4a4a] hover:bg-neutral-100'}`}
          >
            {date.label} {date.sub}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {movies.map((movie) => (
          <div key={movie.id} className="flex gap-4 rounded-lg border border-neutral-200 p-3.5">
            <img
              src={movie.imagePortrait}
              alt={movie.name}
              loading="lazy"
              decoding="async"
              className="h-36 w-24 shrink-0 rounded object-cover"
            />
            <div className="flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <Link
                  to={`${ROUTES.movieDetail}/${movie.slug}`}
                  className="text-sm font-bold text-[#333333] hover:text-[#034ea2]"
                >
                  {movie.name}
                </Link>
                <AgeBadge age={movie.age} />
              </div>
              <p className="text-xs text-neutral-500">2D Phụ Đề</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {times.map((time) => (
                  <Link
                    key={time}
                    to={`${ROUTES.booking}?movie=${movie.slug}&cinema=${cinema.id}&time=${time}&date=${selectedDate}&step=2`}
                    className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-semibold transition hover:border-[#f58020] hover:bg-[#f58020] hover:text-white"
                  >
                    {time}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
