import { SafeImage } from '@/shared/ui/SafeImage';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu } from 'lucide-react';
import { UserMenuDropdown, useAuthStore, useCurrentUser } from '@/features/auth';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';
import { GStarBadge } from '@/shared/ui/GStarBadge';
import { HeaderCinemaMegaMenu } from './HeaderCinemaMegaMenu';
import { HeaderMegaMenu } from './HeaderMegaMenu';
import { HeaderSearch } from './HeaderSearch';
import { HeaderSimpleDropdown, type SimpleDropdownItem } from './HeaderSimpleDropdown';
import { MobileDrawer } from './MobileDrawer';
import { useHeaderMenuState } from './useHeaderMenuState';

const CORNER_ITEMS: SimpleDropdownItem[] = [
  { label: 'Thể Loại Phim', to: ROUTES.showing },
  { label: 'Bình Luận Phim', to: `${ROUTES.reviews}?tab=reviews` },
  { label: 'Blog Điện Ảnh', to: `${ROUTES.reviews}?tab=blogs` },
];

const EVENT_ITEMS: SimpleDropdownItem[] = [
  { label: 'Ưu đãi', to: ROUTES.promotions },
  { label: 'Phim Hay Tháng', to: `${ROUTES.showing}?tab=imax` },
];

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const { openMenu, openMenuNow, scheduleClose, closeMenuAndBlur } = useHeaderMenuState(headerRef);

  const isPhim = pathname === ROUTES.showing || pathname === ROUTES.comingSoon || pathname.startsWith(`${ROUTES.movieDetail}/`);
  const isCorner = pathname.startsWith(ROUTES.reviews);
  const isEvent = pathname.startsWith(ROUTES.promotions);
  const isPremium = pathname === ROUTES.premiumHall;
  const isCinema = pathname.startsWith(ROUTES.cinemas) && !isPremium;
  const isU22 = pathname === ROUTES.u22;

  const navClass = (active: boolean) =>
    `flex items-center gap-1 whitespace-nowrap transition-colors hover:text-[#F58020] ${
      active ? 'font-semibold text-[#F58020]' : 'text-[#4A4A4A]'
    }`;

  const chevronClass = (open: boolean) =>
    `h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-[#F58020]' : ''}`;

  return (
    <header ref={headerRef} className="relative z-40 w-full border-b border-neutral-100 bg-white">
      <div className="mx-auto flex h-[80px] max-w-screen-xl items-center justify-between gap-2 px-4 lg:h-[114px]">
        <div className="flex shrink-0 items-center gap-3 lg:gap-5">
          <Link to={ROUTES.home} className="shrink-0">
            <SafeImage src={GALAXY_ASSETS.logo} alt="CINEMAVERSE" width={320} height={121} loading="eager" className="h-10 aspect-[320/121] w-auto object-contain lg:h-12" />
          </Link>
          <Link to={ROUTES.booking} className="shrink-0">
            <SafeImage src={GALAXY_ASSETS.btnTicket} alt="Mua vé" width={112} height={36} loading="eager" className="h-8 aspect-[112/36] w-auto object-contain transition-transform hover:scale-105 lg:h-9" />
          </Link>
        </div>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-4 text-[14px] font-medium xl:gap-5 lg:flex">
          <div className="relative py-6" onMouseEnter={() => openMenuNow('movies')} onMouseLeave={scheduleClose}>
            <Link to={ROUTES.showing} aria-haspopup="menu" aria-expanded={openMenu === 'movies'} onFocus={() => openMenuNow('movies')} onClick={closeMenuAndBlur} className={navClass(isPhim)}>
              Phim <ChevronDown className={chevronClass(openMenu === 'movies')} />
            </Link>
            <HeaderMegaMenu isOpen={openMenu === 'movies'} onSelect={closeMenuAndBlur} onMouseEnter={() => openMenuNow('movies')} onMouseLeave={scheduleClose} />
          </div>

          <div className="relative py-6" onMouseEnter={() => openMenuNow('cinemaCorner')} onMouseLeave={scheduleClose}>
            <Link to={ROUTES.reviews} aria-haspopup="menu" aria-expanded={openMenu === 'cinemaCorner'} onFocus={() => openMenuNow('cinemaCorner')} onClick={closeMenuAndBlur} className={navClass(isCorner)}>
              Góc Điện Ảnh <ChevronDown className={chevronClass(openMenu === 'cinemaCorner')} />
            </Link>
            <HeaderSimpleDropdown items={CORNER_ITEMS} isOpen={openMenu === 'cinemaCorner'} onSelect={closeMenuAndBlur} onMouseEnter={() => openMenuNow('cinemaCorner')} onMouseLeave={scheduleClose} />
          </div>

          <div className="relative py-6" onMouseEnter={() => openMenuNow('events')} onMouseLeave={scheduleClose}>
            <Link to={ROUTES.promotions} aria-haspopup="menu" aria-expanded={openMenu === 'events'} onFocus={() => openMenuNow('events')} onClick={closeMenuAndBlur} className={navClass(isEvent)}>
              Sự Kiện <ChevronDown className={chevronClass(openMenu === 'events')} />
            </Link>
            <HeaderSimpleDropdown items={EVENT_ITEMS} isOpen={openMenu === 'events'} onSelect={closeMenuAndBlur} onMouseEnter={() => openMenuNow('events')} onMouseLeave={scheduleClose} />
          </div>

          <div className="relative py-6" onMouseEnter={() => openMenuNow('cinemas')} onMouseLeave={scheduleClose}>
            <Link to={ROUTES.cinemas} aria-haspopup="menu" aria-expanded={openMenu === 'cinemas'} onFocus={() => openMenuNow('cinemas')} onClick={closeMenuAndBlur} className={navClass(isCinema)}>
              Rạp/Giá Vé <ChevronDown className={chevronClass(openMenu === 'cinemas')} />
            </Link>
            <HeaderCinemaMegaMenu isOpen={openMenu === 'cinemas'} onSelect={closeMenuAndBlur} onMouseEnter={() => openMenuNow('cinemas')} onMouseLeave={scheduleClose} />
          </div>

          <Link to={ROUTES.premiumHall} onClick={closeMenuAndBlur} className={navClass(isPremium)}>
            Rạp Đặc Biệt
          </Link>

          <Link to={ROUTES.u22} aria-label="Ưu đãi U22 CineG" onClick={closeMenuAndBlur} className={`shrink-0 rounded p-0.5 transition ${isU22 ? 'ring-2 ring-[#F58020]' : 'hover:scale-105'}`}>
            <SafeImage src={GALAXY_ASSETS.u22Badge} alt="U22 CineG" className="h-7 w-auto" />
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5 md:gap-4">
          <HeaderSearch />
          <UserMenuDropdown />
          {!user && (
            <button type="button" onClick={() => openAuthModal('register')} className="hidden shrink-0 xl:block" aria-label="Tham gia G-Star">
              <GStarBadge />
            </button>
          )}
          <button type="button" onClick={() => setMobileOpen(true)} className="rounded p-1.5 text-[#333333] hover:bg-neutral-100 lg:hidden" aria-label="Mở menu">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}
