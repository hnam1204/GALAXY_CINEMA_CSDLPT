import { useMemo, useState } from 'react';
import { useMoviesByTab } from '@/features/movie-catalog';
import { useBanners } from '@/features/hero-banner';
import {
  CinemaMovieSchedule,
  CinemaPriceTable,
  CinemaSelector,
  SHOWTIME_DATES,
  useCinemaGroups,
} from '@/features/showtime';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function CinemasPage() {
  useDocumentMeta(
    'Rạp & Giá Vé | Galaxy Cinema',
    'Tra cứu lịch chiếu, địa chỉ và bảng giá vé hệ thống rạp Galaxy Cinema trên toàn quốc.',
  );
  const [region, setRegion] = useState('TP. Hồ Chí Minh');
  const [cinemaId, setCinemaId] = useState('');
  const [selectedDate, setSelectedDate] = useState(SHOWTIME_DATES[0].id);
  const { data: groups = [], isLoading, isError, refetch } = useCinemaGroups();
  const { data: movies = [] } = useMoviesByTab('showing');
  const { data: banners = [] } = useBanners();
  const regionCinemas = useMemo(
    () => groups.find((group) => group.region === region)?.cinemas || [],
    [groups, region],
  );
  const activeCinema = regionCinemas.find((cinema) => cinema.id === cinemaId) || regionCinemas[0];

  if (isLoading) return <QueryLoadingState />;
  if (isError)
    return (
      <QueryErrorState onRetry={() => void refetch()} message="Không thể tải danh sách rạp." />
    );
  if (!activeCinema) return <QueryEmptyState message="Chưa có dữ liệu rạp chiếu." />;

  const handleRegionChange = (nextRegion: string) => {
    setRegion(nextRegion);
    setCinemaId(groups.find((group) => group.region === nextRegion)?.cinemas[0]?.id || '');
  };

  return (
    <div className="pb-12">
      <div className="relative h-56 w-full overflow-hidden bg-neutral-900 sm:h-72">
        <img
          src={banners[0]?.image || banners[0]?.imageLandscape}
          alt={activeCinema.name}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover opacity-80"
        />
      </div>
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8">
        <CinemaSelector
          region={region}
          cinemaId={activeCinema.id}
          groups={groups}
          activeCinema={activeCinema}
          onRegionChange={handleRegionChange}
          onCinemaChange={setCinemaId}
        />
        <CinemaMovieSchedule
          cinema={activeCinema}
          movies={movies.slice(0, 6)}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
        />
        <CinemaPriceTable cinemaName={activeCinema.name} />
      </div>
    </div>
  );
}
