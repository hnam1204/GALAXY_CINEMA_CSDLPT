import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { formatDistanceKm, getCinemaDistanceKm, sortCinemasByDistance } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { LocateNearestButton } from '@/shared/ui/LocateNearestButton';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { SHOWTIME_DATES } from '../api/showtimeApi';
import type { Showtime } from '../model/showtime.types';
import { useCinemaGroups, useShowtimes } from '../model/useShowtimeData';

interface ShowtimeSelectorProps {
  movieSlug: string;
}

export function ShowtimeSelector({ movieSlug }: ShowtimeSelectorProps) {
  const [selectedDate, setSelectedDate] = useState(SHOWTIME_DATES[0].id);
  const [region, setRegion] = useState('Toàn quốc');
  const [cinemaFilter, setCinemaFilter] = useState('all');
  const coords = useLocationStore((s) => s.coords);
  const triggerMovieDetailAutoLocation = useLocationStore((s) => s.triggerMovieDetailAutoLocation);
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: showtimes = [], isLoading } = useShowtimes({ movieSlug, date: selectedDate });

  useEffect(() => {
    void triggerMovieDetailAutoLocation();
  }, [triggerMovieDetailAutoLocation]);

  const regionCinemas = useMemo(() => {
    const groups = region === 'Toàn quốc' ? cinemaGroups : cinemaGroups.filter((g) => g.region === region);
    return sortCinemasByDistance(groups.flatMap((g) => g.cinemas), coords);
  }, [cinemaGroups, region, coords]);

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
              className={`flex h-[65px] w-[80px] shrink-0 flex-col items-center justify-center rounded text-xs font-semibold transition-colors ${selectedDate === date.id ? 'bg-[#034EA2] text-white' : 'text-[#4A4A4A] hover:bg-neutral-100'}`}
            >
              <span>{date.label}</span>
              <span className="mt-0.5 text-[11px] opacity-90">{date.sub}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LocateNearestButton />
          <select
            aria-label="Chọn khu vực lịch chiếu"
            value={region}
            onChange={(e) => { setRegion(e.target.value); setCinemaFilter('all'); }}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#034ea2]"
          >
            <option value="Toàn quốc">Toàn quốc</option>
            {cinemaGroups.map((g) => <option key={g.region} value={g.region}>{g.region}</option>)}
          </select>
          <select
            aria-label="Chọn cụm rạp lịch chiếu"
            value={cinemaFilter}
            onChange={(e) => setCinemaFilter(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#034ea2]"
          >
            <option value="all">Tất cả rạp</option>
            {regionCinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
        <div data-testid="movie-cinema-schedules" className="divide-y divide-neutral-200">
          {cinemaSchedules.map(({ cinema, formats }) => {
            const dist = getCinemaDistanceKm(cinema, coords);
            const mapsUrl =
              cinema.lat != null && cinema.lng != null
                ? `https://www.google.com/maps/dir/?api=1&destination=${cinema.lat},${cinema.lng}`
                : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${cinema.name} ${cinema.address}`)}`;
            return (
              <div key={cinema.id} className="py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-[#333333]">{cinema.name}</h3>
                  {dist !== null && (
                    <span data-testid="movie-cinema-distance" className="inline-flex h-5 items-center rounded-full bg-blue-50 px-2 text-[11px] font-bold text-[#034EA2]">
                      ~{formatDistanceKm(dist)}
                    </span>
                  )}
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#034EA2] hover:underline">
                    Chỉ đường <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="mb-3 text-xs text-neutral-500">{cinema.address}</p>
                <div className="space-y-3">
                  {formats.map(([formatLabel, slots]) => (
                    <div key={formatLabel} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                      <span className="w-48 shrink-0 text-xs font-semibold text-[#4a4a4a]">{formatLabel}</span>
                      <div className="flex flex-wrap gap-2">
                        {slots.map((showtime) => (
                          <Link
                            key={showtime.id}
                            to={`${ROUTES.booking}?showtimeId=${showtime.id}&movie=${movieSlug}&cinema=${cinema.slug}&time=${showtime.time}&date=${selectedDate}&step=2`}
                            className="inline-flex h-[38px] min-w-[102px] items-center justify-center rounded border border-[#E5E7EB] text-xs font-semibold text-[#333333] transition-colors hover:border-[#034EA2] hover:bg-[#034EA2] hover:text-white"
                          >
                            {showtime.time}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
