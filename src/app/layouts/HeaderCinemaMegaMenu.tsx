import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCinemaGroups } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';

export function HeaderCinemaMegaMenu() {
  const { data: groups = [] } = useCinemaGroups();
  const [activeRegion, setActiveRegion] = useState('');
  const currentGroup = groups.find((group) => group.region === activeRegion) || groups[0];

  const closeOnSelect = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  return (
    <div
      role="menu"
      className="pointer-events-none invisible absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
    >
      <div className="grid max-h-[calc(100vh-130px)] grid-cols-12 overflow-hidden rounded-[4px] border border-black/5 bg-white shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        <ul className="col-span-5 max-h-[calc(100vh-130px)] divide-y divide-neutral-100 overflow-y-auto border-r border-neutral-200 bg-neutral-50/70 py-1">
          {groups.map((group) => {
            const isActive = currentGroup?.region === group.region;
            return (
              <li key={group.region}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveRegion(group.region)}
                  onFocus={() => setActiveRegion(group.region)}
                  onClick={() => setActiveRegion(group.region)}
                  className={`flex w-full items-center justify-between border-l-4 px-3.5 py-2.5 text-left text-[13px] font-semibold transition-all duration-300 ${
                    isActive
                      ? 'border-[#FD841F] bg-[#FB770B]/10 text-[#F26B38]'
                      : 'border-transparent text-[#4A4A4A] hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38]'
                  }`}
                >
                  <span className="truncate">{group.region}</span>
                  <span className="ml-1 shrink-0 text-[11px] opacity-75">({group.cinemas.length})</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="col-span-7 max-h-[calc(100vh-130px)] overflow-y-auto p-3">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            {currentGroup ? `${currentGroup.region} · ${currentGroup.cinemas.length} RẠP` : 'HỆ THỐNG RẠP'}
          </p>
          <ul className="space-y-0.5">
            {(currentGroup?.cinemas || []).map((cinema) => (
              <li key={cinema.id}>
                <Link
                  role="menuitem"
                  to={`${ROUTES.cinemas}/${cinema.slug}`}
                  onClick={closeOnSelect}
                  className="block whitespace-nowrap border-l-4 border-transparent px-2.5 py-2 text-[13px] font-medium text-[#333333] transition-all duration-300 hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38]"
                >
                  {cinema.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
