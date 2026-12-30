import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCinemaGroups } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';

interface HeaderCinemaMegaMenuProps {
  isOpen: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export function HeaderCinemaMegaMenu({
  isOpen,
  onSelect,
  onMouseEnter,
  onMouseLeave,
}: HeaderCinemaMegaMenuProps) {
  const { data: groups = [], isLoading } = useCinemaGroups();
  const [activeRegion, setActiveRegion] = useState('');
  const currentGroup = groups.find((group) => group.region === activeRegion) || groups[0];

  return (
    <div
      role="menu"
      aria-hidden={!isOpen}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 pt-2 transition-[opacity,transform] duration-150 ease-out ${
        isOpen
          ? 'pointer-events-auto visible translate-y-0 opacity-100'
          : 'pointer-events-none invisible translate-y-1 opacity-0'
      }`}
    >
      <div className="grid max-h-[calc(100dvh-120px)] grid-cols-12 overflow-hidden rounded-[4px] border border-black/5 bg-white shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        {isLoading && groups.length === 0 ? (
          <div className="col-span-12 space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-6 rounded glx-skeleton" />
            ))}
          </div>
        ) : (
          <>
            <ul className="glx-thin-scroll col-span-5 max-h-[calc(100dvh-120px)] divide-y divide-neutral-100 overflow-y-auto border-r border-neutral-200 bg-neutral-50/70 py-1">
              {groups.map((group) => {
                const isActive = currentGroup?.region === group.region;
                return (
                  <li key={group.region}>
                    <button
                      type="button"
                      tabIndex={isOpen ? 0 : -1}
                      onMouseEnter={() => setActiveRegion(group.region)}
                      onFocus={() => setActiveRegion(group.region)}
                      onClick={() => setActiveRegion(group.region)}
                      className={`flex w-full items-center justify-between border-l-4 px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors duration-300 ${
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
            <div className="glx-thin-scroll col-span-7 max-h-[calc(100dvh-120px)] overflow-y-auto p-3">
              <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                {currentGroup ? `${currentGroup.region} · ${currentGroup.cinemas.length} RẠP` : 'HỆ THỐNG RẠP'}
              </p>
              <ul className="space-y-0.5">
                {(currentGroup?.cinemas || []).map((cinema) => (
                  <li key={cinema.id}>
                    <Link
                      role="menuitem"
                      tabIndex={isOpen ? 0 : -1}
                      to={`${ROUTES.cinemas}/${cinema.slug}`}
                      onClick={onSelect}
                      className="block whitespace-nowrap border-l-4 border-transparent px-2.5 py-2 text-[13px] font-medium text-[#333333] transition-colors duration-300 hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38]"
                    >
                      {cinema.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
