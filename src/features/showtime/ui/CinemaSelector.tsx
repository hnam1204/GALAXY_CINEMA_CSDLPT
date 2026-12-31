import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { formatDistanceKm, getCinemaDistanceKm, sortCinemasByDistance, type GeoCoords } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { LocateNearestButton } from '@/shared/ui/LocateNearestButton';
import type { Cinema, CinemaGroup } from '../model/showtime.types';

interface CinemaSelectorProps {
  region: string;
  cinemaSlug: string;
  groups: CinemaGroup[];
  activeCinema: Cinema;
  onRegionChange: (region: string) => void;
  onCinemaChange: (cinemaSlug: string) => void;
  onLocated?: (coords: GeoCoords) => void;
}

export function CinemaSelector({
  region,
  cinemaSlug,
  groups,
  activeCinema,
  onRegionChange,
  onCinemaChange,
  onLocated,
}: CinemaSelectorProps) {
  const coords = useLocationStore((s) => s.coords);
  const activeDist = getCinemaDistanceKm(activeCinema, coords);
  const regionCinemas = sortCinemasByDistance(
    groups.find((group) => group.region === region)?.cinemas ?? [],
    coords,
  );
  const directionsUrl =
    activeCinema.lat != null && activeCinema.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${activeCinema.lat},${activeCinema.lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${activeCinema.name} ${activeCinema.address}`)}`;

  return (
    <div className="space-y-3 border-b border-neutral-200 pb-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#777777]">
        <Link to={ROUTES.home} className="hover:text-[#F58020]">Trang chủ</Link>
        <span>/</span>
        <Link to={ROUTES.cinemas} className="hover:text-[#F58020]">Rạp</Link>
        <span>/</span>
        <span className="font-semibold text-[#333333]">{activeCinema.name}</span>
      </nav>

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold text-[#4A4A4A]">{activeCinema.name}</h1>
            {activeDist !== null && (
              <span
                data-testid="active-cinema-distance"
                className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#034EA2]"
              >
                ~{formatDistanceKm(activeDist)}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4A4A4A]">
            <p className="flex items-start gap-1.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58020]" />
              <span>{activeCinema.address}</span>
            </p>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#034EA2] hover:underline"
            >
              Chỉ đường Google Maps <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4A4A4A]">
            <Phone className="h-4 w-4 shrink-0 text-[#034EA2]" />
            <span>Hotline: 1900 2224 (9:00 - 22:00)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LocateNearestButton onLocated={onLocated} />
          <select
            aria-label="Chọn khu vực rạp"
            value={region}
            onChange={(e) => onRegionChange(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#034EA2]"
          >
            {groups.map((group) => (
              <option key={group.region} value={group.region}>{group.region}</option>
            ))}
          </select>
          <select
            aria-label="Chọn cụm rạp"
            value={cinemaSlug}
            onChange={(e) => onCinemaChange(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#034EA2]"
          >
            {regionCinemas.map((cinema) => {
              const dist = getCinemaDistanceKm(cinema, coords);
              return (
                <option key={cinema.id} value={cinema.slug}>
                  {cinema.name}{dist !== null ? ` (~${formatDistanceKm(dist)})` : ''}
                </option>
              );
            })}
          </select>
        </div>
      </div>
    </div>
  );
}
