import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMoviesByTab } from '@/features/movie-catalog';
import { useBanners } from '@/features/hero-banner';
import {
  CinemaGalleryBanner,
  CinemaMapSection,
  CinemaMovieSchedule,
  CinemaPriceTable,
  CinemaSelector,
  SHOWTIME_DATES,
  useCinemaGroups,
} from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';
import { useFeedbackStore } from '@/shared/feedback';
import { sortCinemasByDistance, type GeoCoords } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { QueryEmptyState, QueryErrorState } from '@/shared/ui/QueryState';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

function CinemaPageSkeleton() {
  return (
    <div className="min-h-[1800px] pb-12">
      <div className="h-56 w-full glx-skeleton sm:h-72" />
      <div className="mx-auto max-w-screen-xl space-y-10 px-4 py-8">
        <div className="h-14 rounded-lg glx-skeleton" />
        <div className="min-h-[420px] rounded-lg glx-skeleton" />
        <div className="min-h-[760px] rounded-lg glx-skeleton" />
      </div>
    </div>
  );
}

export default function CinemasPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryCinema = searchParams.get('cinema') || '';
  const [selectedDate, setSelectedDate] = useState(SHOWTIME_DATES[0].id);

  const { data: groups = [], isLoading, isError, refetch } = useCinemaGroups();
  const { data: movies = [] } = useMoviesByTab('showing');
  const { data: banners = [] } = useBanners();
  const coords = useLocationStore((s) => s.coords);
  const initEdgeLocation = useLocationStore((s) => s.initEdgeLocation);
  const setPreferredCity = useLocationStore((s) => s.setPreferredCity);
  const setPreferredCinemaId = useLocationStore((s) => s.setPreferredCinemaId);

  useEffect(() => {
    void initEdgeLocation();
  }, [initEdgeLocation]);

  const allEntries = useMemo(
    () => groups.flatMap((group) => group.cinemas.map((cinema) => ({ region: group.region, cinema }))),
    [groups],
  );

  const matched = useMemo(() => {
    const key = slug || queryCinema;
    if (key) {
      const found = allEntries.find((e) => e.cinema.slug === key || e.cinema.id === key);
      if (found) return found;
    }
    if (coords && allEntries.length > 0) {
      const nearest = sortCinemasByDistance(allEntries.map((e) => e.cinema), coords)[0];
      const found = allEntries.find((e) => e.cinema.id === nearest?.id);
      if (found) return found;
    }
    return allEntries[0] ?? null;
  }, [allEntries, coords, queryCinema, slug]);

  const notifiedSlugRef = useRef('');

  useEffect(() => {
    if (!matched) return;
    if (slug && slug !== matched.cinema.slug && notifiedSlugRef.current !== slug) {
      notifiedSlugRef.current = slug;
      const exact = allEntries.some((e) => e.cinema.slug === slug || e.cinema.id === slug);
      if (!exact) {
        useFeedbackStore.getState().pushToast({ tone: 'info', message: `Không tìm thấy rạp "${slug}", đang hiển thị ${matched.cinema.name}.` });
      }
    }
    if (slug !== matched.cinema.slug) {
      navigate(`${ROUTES.cinemas}/${matched.cinema.slug}`, { replace: true });
    }
  }, [allEntries, matched, navigate, slug]);

  useDocumentMeta(
    matched ? `${matched.cinema.name} | Lịch Chiếu & Giá Vé | CINEMAVERSE` : 'Rạp & Giá Vé | CINEMAVERSE',
    matched
      ? `Xem lịch chiếu, bảng giá vé 2D/IMAX và bản đồ đường đi tới ${matched.cinema.name} (${matched.cinema.address}).`
      : 'Tra cứu lịch chiếu, địa chỉ và bảng giá vé hệ thống rạp CINEMAVERSE trên toàn quốc.',
  );

  if (isLoading) return <CinemaPageSkeleton />;
  if (isError) return <QueryErrorState onRetry={() => void refetch()} message="Không thể tải danh sách rạp." />;
  if (!matched) return <QueryEmptyState message="Chưa có dữ liệu rạp chiếu." />;

  const { region, cinema: activeCinema } = matched;
  const gallerySlides = banners.slice(0, 4).map((b) => ({ id: b.id, image: b.image || b.imageLandscape, title: b.name }));
  const handleRegionChange = (nextRegion: string) => {
    setPreferredCity(nextRegion);
    const first = groups.find((g) => g.region === nextRegion)?.cinemas[0];
    if (first) { setPreferredCinemaId(first.id); navigate(`${ROUTES.cinemas}/${first.slug}`); }
  };
  const handleLocated = (nextCoords: GeoCoords) => {
    const nearest = sortCinemasByDistance(allEntries.map((e) => e.cinema), nextCoords)[0];
    if (nearest) {
      setPreferredCinemaId(nearest.id);
      if (nearest.region) setPreferredCity(nearest.region);
      navigate(`${ROUTES.cinemas}/${nearest.slug}`);
    }
  };

  return (
    <div className="min-h-[1800px] pb-12">
      <CinemaGalleryBanner cinemaName={activeCinema.name} slides={gallerySlides} />
      <div className="mx-auto max-w-screen-xl space-y-10 px-4 py-8">
        <CinemaSelector
          region={region}
          cinemaSlug={activeCinema.slug}
          groups={groups}
          activeCinema={activeCinema}
          onRegionChange={handleRegionChange}
          onCinemaChange={(nextSlug) => {
            const picked = allEntries.find((e) => e.cinema.slug === nextSlug)?.cinema;
            if (picked) setPreferredCinemaId(picked.id);
            navigate(`${ROUTES.cinemas}/${nextSlug}`);
          }}
          onLocated={handleLocated}
        />
        <CinemaMovieSchedule
          cinema={activeCinema}
          movies={movies.slice(0, 6)}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
        />
        <CinemaPriceTable cinemaName={activeCinema.name} />
        <CinemaMapSection cinema={activeCinema} />
      </div>
    </div>
  );
}
