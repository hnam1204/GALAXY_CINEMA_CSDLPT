import { Link } from 'react-router-dom';
import { useCinemaGroups } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';

export function FooterCinemaDirectory() {
  const { data: cinemas = [] } = useCinemaGroups();

  return (
    <div className="border-b border-neutral-600 py-8">
      <h4 className="mb-4 text-sm font-bold uppercase tracking-wide text-white">HỆ THỐNG RẠP</h4>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
        {cinemas.map((group) => (
          <div key={group.region}>
            <p className="mb-2 text-[11px] font-bold uppercase text-white">{group.region}</p>
            <ul className="space-y-1.5">
              {group.cinemas.map((cinema) => (
                <li key={cinema.id}>
                  <Link
                    to={`${ROUTES.cinemas}/${cinema.slug}`}
                    className="transition-colors hover:text-[#F58020]"
                  >
                    {cinema.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
