import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SHOWTIME_DATES, SHOWTIME_FORMATS } from '../api/showtimeApi';
import { useCinemaGroups, useShowtimes } from '../model/useShowtimeData';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';

interface ShowtimeSelectorProps {
  movieSlug: string;
}

export function ShowtimeSelector({ movieSlug }: ShowtimeSelectorProps) {
  const [selectedDate, setSelectedDate] = useState(SHOWTIME_DATES[0].id);
  const [region, setRegion] = useState('Toàn quốc');
  const [cinemaFilter, setCinemaFilter] = useState('all');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: showtimes = [] } = useShowtimes({ movieSlug, date: selectedDate });
  const filteredGroups = useMemo(() => {
    const groups =
      region === 'Toàn quốc'
        ? cinemaGroups
        : cinemaGroups.filter((group) => group.region === region);
    return groups
      .flatMap((group) => group.cinemas)
      .filter((cinema) => cinemaFilter === 'all' || cinema.id === cinemaFilter);
  }, [cinemaGroups, cinemaFilter, region]);

  return (
    <section className="mt-8">
      <SectionHeading title="Lịch Chiếu" className="mb-4" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {SHOWTIME_DATES.map((date) => (
            <button
              key={date.id}
              type="button"
              onClick={() => setSelectedDate(date.id)}
              className={`flex flex-col items-center rounded px-4 py-2 text-xs font-semibold transition ${selectedDate === date.id ? 'bg-[#034ea2] text-white' : 'text-[#4a4a4a] hover:bg-neutral-100'}`}
            >
              <span>{date.label}</span>
              <span className="mt-0.5 text-[11px] opacity-90">{date.sub}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setCinemaFilter('all');
            }}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#034ea2]"
          >
            <option value="Toàn quốc">Toàn quốc</option>
            {cinemaGroups.map((group) => (
              <option key={group.region} value={group.region}>
                {group.region}
              </option>
            ))}
          </select>
          <select
            value={cinemaFilter}
            onChange={(e) => setCinemaFilter(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#034ea2]"
          >
            <option value="all">Tất cả rạp</option>
            {cinemaGroups
              .flatMap((group) => group.cinemas)
              .map((cinema) => (
                <option key={cinema.id} value={cinema.id}>
                  {cinema.name}
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="divide-y divide-neutral-200">
        {filteredGroups.slice(0, 5).map((cinema) => (
          <div key={cinema.id} className="py-5">
            <h3 className="text-base font-bold text-[#333333]">{cinema.name}</h3>
            <p className="mb-3 text-xs text-neutral-500">{cinema.address}</p>
            <div className="space-y-3">
              {SHOWTIME_FORMATS.map((format) => (
                <div
                  key={format.label}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
                >
                  <span className="w-48 shrink-0 text-xs font-semibold text-[#4a4a4a]">
                    {format.label}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {showtimes
                      .filter(
                        (showtime) =>
                          showtime.cinemaId === cinema.id && showtime.format === format.label,
                      )
                      .map((showtime) => (
                        showtime.isBookable ? (
                          <Link
                            key={`${cinema.id}-${showtime.id}`}
                            to={`${ROUTES.booking}?showtimeId=${showtime.id}&movie=${movieSlug}&cinema=${cinema.id}&time=${showtime.time}&date=${selectedDate}&step=2`}
                            className="rounded border border-neutral-300 px-3.5 py-1.5 text-xs font-semibold text-[#333333] transition hover:border-[#f58020] hover:bg-[#f58020] hover:text-white"
                          >
                            {showtime.time}
                          </Link>
                        ) : (
                          <span
                            key={`${cinema.id}-${showtime.id}`}
                            className="cursor-not-allowed rounded border border-neutral-200 bg-neutral-100 px-3.5 py-1.5 text-xs font-semibold text-neutral-400"
                          >
                            {showtime.time} · Đã đóng bán
                          </span>
                        )
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
