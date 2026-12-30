import { SafeImage } from '@/shared/ui/SafeImage';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useMoviesByTab } from '@/features/movie-catalog';
import { SHOWTIME_DATES, useCinemaGroups, useShowtimes } from '@/features/showtime';
import { useBookingStore } from '../model/bookingStore';

const CITIES = [
  'TP. Hồ Chí Minh',
  'Hà Nội',
  'Miền Trung',
  'Mê Kông & Miền Nam',
  'Hải Phòng & Quảng Ninh',
];

export function Step1SelectShowtime() {
  const { city, movieSlug, cinemaId, showtimeId, date, setSelection } = useBookingStore();
  const { data: movies = [] } = useMoviesByTab('showing');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const activeDate = date || SHOWTIME_DATES[0].id;
  const { data: showtimes = [] } = useShowtimes({ movieSlug: movieSlug || undefined, date: activeDate });
  const [openSection, setOpenSection] = useState<'city' | 'movie' | 'time'>('city');
  const cinemas = cinemaGroups.find((group) => group.region === city)?.cinemas || [];

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === 'city' ? 'movie' : 'city')}
          className="flex w-full items-center justify-between text-base font-bold text-[#333333]"
        >
          <span>Chọn vị trí{city ? ` — ${city}` : ''}</span>
          <ChevronDown className="h-4 w-4" />
        </button>
        {openSection === 'city' && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {CITIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setSelection({ city: item, cinemaId: '', showtimeId: '' });
                  setOpenSection('movie');
                }}
                className={`rounded border px-3.5 py-2 text-xs font-semibold transition ${city === item ? 'border-[#034ea2] bg-[#034ea2] text-white' : 'border-neutral-300 text-[#333333] hover:border-[#034ea2]'}`}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
        <button
          type="button"
          onClick={() => setOpenSection(openSection === 'movie' ? 'time' : 'movie')}
          className="flex w-full items-center justify-between text-base font-bold text-[#333333]"
        >
          <span>Chọn phim</span>
          <ChevronDown className="h-4 w-4" />
        </button>
        {openSection === 'movie' && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {movies.slice(0, 8).map((movie) => (
              <button
                key={movie.id}
                type="button"
                onClick={() => {
                  setSelection({ movieSlug: movie.slug, showtimeId: '', date: activeDate });
                  setOpenSection('time');
                }}
                className={`rounded-md border p-1.5 text-left transition ${movieSlug === movie.slug ? 'border-[#f58020] ring-2 ring-[#f58020]/30' : 'border-neutral-200'}`}
              >
                <SafeImage
                  src={movie.imagePortrait}
                  alt={movie.name}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[2/3] w-full rounded object-cover"
                />
                <p className="mt-1.5 line-clamp-1 text-xs font-bold text-[#333333]">{movie.name}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
        <button
          type="button"
          onClick={() => setOpenSection('time')}
          className="flex w-full items-center justify-between text-base font-bold text-[#333333]"
        >
          <span>Chọn rạp &amp; suất chiếu</span>
          <ChevronDown className="h-4 w-4" />
        </button>
        {openSection === 'time' && (
          <div className="mt-4 space-y-4">
            {cinemas.length === 0 ? (
              <p className="text-sm text-neutral-500">Vui lòng chọn vị trí trước.</p>
            ) : (
              cinemas.map((cinema) => {
                const slots = showtimes.filter((st) => st.cinemaId === cinema.id);
                if (slots.length === 0) return null;
                return (
                  <div
                    key={cinema.id}
                    className="border-t border-neutral-100 pt-3 first:border-t-0 first:pt-0"
                  >
                    <p className="mb-2 text-sm font-bold text-[#333333]">{cinema.name}</p>
                    <div className="flex flex-wrap gap-2">
                      {slots.map((st) => {
                        const active = showtimeId === st.id && cinemaId === cinema.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            disabled={!st.isBookable}
                            onClick={() =>
                              st.isBookable && setSelection({
                                showtimeId: st.id,
                                cinemaId: cinema.id,
                                date: st.date,
                                time: st.time,
                                format: st.format,
                              })
                            }
                            className={`rounded border px-3.5 py-1.5 text-xs font-semibold transition ${active ? 'border-[#f58020] bg-[#f58020] text-white' : st.isBookable ? 'border-neutral-300 text-[#333333] hover:border-[#f58020]' : 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400'}`}
                          >
                            {st.time}{!st.isBookable ? ' — Đã đóng bán' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
