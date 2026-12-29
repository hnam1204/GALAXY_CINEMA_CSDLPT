import type { Cinema, CinemaGroup } from '../model/showtime.types';

interface CinemaSelectorProps {
  region: string;
  cinemaId: string;
  groups: CinemaGroup[];
  activeCinema: Cinema;
  onRegionChange: (region: string) => void;
  onCinemaChange: (cinemaId: string) => void;
}

export function CinemaSelector({
  region,
  cinemaId,
  groups,
  activeCinema,
  onRegionChange,
  onCinemaChange,
}: CinemaSelectorProps) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-center">
      <div>
        <h1 className="text-2xl font-extrabold text-[#333333]">{activeCinema.name}</h1>
        <p className="mt-1 text-sm text-neutral-600">📍 {activeCinema.address}</p>
        <p className="mt-1 text-sm text-neutral-600">☎ Hotline: 1900 2224</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <select
          value={region}
          onChange={(e) => onRegionChange(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold outline-none"
        >
          {groups.map((group) => (
            <option key={group.region} value={group.region}>
              {group.region}
            </option>
          ))}
        </select>
        <select
          value={cinemaId}
          onChange={(e) => onCinemaChange(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold outline-none"
        >
          {groups
            .find((group) => group.region === region)
            ?.cinemas.map((cinema) => (
              <option key={cinema.id} value={cinema.id}>
                {cinema.name}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}
