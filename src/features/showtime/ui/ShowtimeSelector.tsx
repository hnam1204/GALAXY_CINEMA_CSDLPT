import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SHOWTIME_DATES } from '../api/showtimeApi';
import { useCinemaGroups, useShowtimes } from '../model/useShowtimeData';
import type { Showtime } from '../model/showtime.types';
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
  const { data: showtimes = [], isLoading } = useShowtimes({ movieSlug, date: selectedDate });

  const regionCinemas = useMemo(() => {
    const groups =
      region === 'Toàn quốc'
        ? cinemaGroups
        : cinemaGroups.filter((group) => group.region === region);
    return groups.flatMap((group) => group.cinemas);
  }, [cinemaGroups, region]);

  const cinemaSchedules = useMemo(() => {
    const bookable = showtimes.filter((item) => item.isBookable);
    return regionCinemas
      .filter((cinema) => cinemaFilter === 'all' || cinema.id === cinemaFilter)
      .map((cinema) => {
        const formatMap = new Map<string, Showtime[]>();
        for (const item of bookable) {
          if (item.cinemaId !== cinema.id) continue;
          const list = formatMap.get(item.format) ?? [];
          list.push(item);
          formatMap.set(item.format, list);
        }
        return { cinema, formats: Array.from(formatMap.entries()) };
      })
      .filter((entry) => entry.formats.length > 0);
  }, [cinemaFilter, regionCinemas, showtimes]);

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
              className={`flex h-[65px] w-[80px] shrink-0 flex-col items-center justify-center rounded text-xs font-semibold transition ${selectedDate === date.id ? 'bg-[#034EA2] text-white' : 'text-[#4A4A4A] hover:bg-neutral-100'}`}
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
            {regionCinemas.map((cinema) => (
              <option key={cinema.id} value={cinema.id}>
                {cinema.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {isLoading ? (
        <p className="py-8 text-center text-sm text-neutral-500">Đang tải lịch chiếu...</p>
      ) : cinemaSchedules.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500">
          Chưa có suất chiếu mở bán cho ngày đã chọn. Vui lòng chọn ngày hoặc rạp khác.
        </p>
      ) : (
        <div className="divide-y divide-neutral-200">
          {cinemaSchedules.map(({ cinema, formats }) => (
            <div key={cinema.id} className="py-5">
              <h3 className="text-base font-bold text-[#333333]">{cinema.name}</h3>
              <p className="mb-3 text-xs text-neutral-500">{cinema.address}</p>
              <div className="space-y-3">
                {formats.map(([formatLabel, slots]) => (
                  <div
                    key={formatLabel}
                    className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className="w-48 shrink-0 text-xs font-semibold text-[#4a4a4a]">
                      {formatLabel}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {slots.map((showtime) => (
                        <Link
                          key={showtime.id}
                          to={`${ROUTES.booking}?showtimeId=${showtime.id}&movie=${movieSlug}&cinema=${cinema.id}&time=${showtime.time}&date=${selectedDate}&step=2`}
                          className="inline-flex h-[38px] min-w-[102px] items-center justify-center rounded border border-[#E5E7EB] text-xs font-semibold text-[#333333] transition hover:border-[#034EA2] hover:bg-[#034EA2] hover:text-white"
                        >
                          {showtime.time}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
