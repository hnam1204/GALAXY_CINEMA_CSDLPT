import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Menu, Search } from 'lucide-react';
import { UserMenuDropdown, useAuthStore, useCurrentUser } from '@/features/auth';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';
import { HeaderMegaMenu } from './HeaderMegaMenu';
import { MobileDrawer } from './MobileDrawer';

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-neutral-100">
      <div className="mx-auto flex h-16 md:h-20 lg:h-[92px] max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link to={ROUTES.home} className="shrink-0">
            <img
              src={GALAXY_ASSETS.logo}
              alt="Galaxy Cinema"
              className="h-9 md:h-11 w-auto object-contain"
            />
          </Link>
          <Link to={ROUTES.booking} className="hidden sm:block shrink-0">
            <img
              src={GALAXY_ASSETS.btnTicket}
              alt="Mua vé"
              className="h-8 md:h-9 w-auto object-contain transition-transform hover:scale-105"
            />
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-5 text-[14px] font-medium text-[#4a4a4a]">
          <div className="group relative py-3">
            <Link
              to={ROUTES.showing}
              className="flex items-center gap-1 hover:text-[#f58020] transition-colors"
            >
              Phim <ChevronDown className="h-3.5 w-3.5" />
            </Link>
            <HeaderMegaMenu />
          </div>

          <Link to={ROUTES.reviews} className="flex items-center gap-1 hover:text-[#f58020]">
            Góc Điện Ảnh <ChevronDown className="h-3.5 w-3.5" />
          </Link>
          <Link to={ROUTES.promotions} className="flex items-center gap-1 hover:text-[#f58020]">
            Sự Kiện <ChevronDown className="h-3.5 w-3.5" />
          </Link>
          <Link to={ROUTES.cinemas} className="flex items-center gap-1 hover:text-[#f58020]">
            Rạp/Giá Vé <ChevronDown className="h-3.5 w-3.5" />
          </Link>
          <Link to={`${ROUTES.cinemas}?special=1`} className="hover:text-[#f58020]">
            Rạp Đặc Biệt
          </Link>
          <Link to={ROUTES.promotions} className="shrink-0">
            <img src={GALAXY_ASSETS.u22Badge} alt="U22 CineG" className="h-7 w-auto" />
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          {searchOpen ? (
            <div className="hidden md:flex items-center rounded border border-neutral-300 px-2.5 py-1">
              <input
                type="text"
                placeholder="Tìm tên phim..."
                autoFocus
                onBlur={() => setSearchOpen(false)}
                className="w-36 text-xs outline-none"
              />
              <Search className="h-4 w-4 text-neutral-500" />
            </div>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:inline-flex p-1.5 text-neutral-500 hover:text-[#f58020]"
              aria-label="Tìm kiếm"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <UserMenuDropdown />

          {!user && (
            <button
              onClick={() => openAuthModal('register')}
              className="hidden xl:block shrink-0"
              aria-label="Tham gia G-Star"
            >
              <img src={GALAXY_ASSETS.gstarBadge} alt="G-Star" className="h-8 w-auto" />
            </button>
          )}

          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded p-1.5 text-neutral-700 hover:bg-neutral-100"
            aria-label="Mở menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}
