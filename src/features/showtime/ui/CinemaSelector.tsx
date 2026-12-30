import { Link } from 'react-router-dom';
import { MapPin, Phone } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import type { Cinema, CinemaGroup } from '../model/showtime.types';

interface CinemaSelectorProps {
  region: string;
  cinemaSlug: string;
  groups: CinemaGroup[];
  activeCinema: Cinema;
  onRegionChange: (region: string) => void;
  onCinemaChange: (cinemaSlug: string) => void;
}

export function CinemaSelector({
  region,
  cinemaSlug,
  groups,
  activeCinema,
  onRegionChange,
  onCinemaChange,
}: CinemaSelectorProps) {
  return (
    <div className="space-y-3 border-b border-neutral-200 pb-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#777777]">
        <Link to={ROUTES.home} className="hover:text-[#F58020]">
          Trang chủ
        </Link>
        <span>/</span>
        <Link to={ROUTES.cinemas} className="hover:text-[#F58020]">
          Rạp
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#333333]">{activeCinema.name}</span>
      </nav>

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-[22px] font-bold text-[#4A4A4A]">{activeCinema.name}</h1>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-[#4A4A4A]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58020]" />
            <span>{activeCinema.address}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4A4A4A]">
            <Phone className="h-4 w-4 shrink-0 text-[#034EA2]" />
            <span>Hotline: 1900 2224 (9:00 - 22:00)</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Chọn khu vực rạp"
            value={region}
            onChange={(e) => onRegionChange(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#034EA2]"
          >
            {groups.map((group) => (
              <option key={group.region} value={group.region}>
                {group.region}
              </option>
            ))}
          </select>
          <select
            aria-label="Chọn cụm rạp"
            value={cinemaSlug}
            onChange={(e) => onCinemaChange(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#034EA2]"
          >
            {groups
              .find((group) => group.region === region)
              ?.cinemas.map((cinema) => (
                <option key={cinema.id} value={cinema.slug}>
                  {cinema.name}
                </option>
              ))}
          </select>
        </div>
      </div>
    </div>
  );
}
