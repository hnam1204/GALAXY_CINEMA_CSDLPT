import { SafeImage } from '@/shared/ui/SafeImage';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Search, User, X } from 'lucide-react';
import { confirmLogoutDialog, useAuthStore, useCurrentUser, useLogoutMutation } from '@/features/auth';
import { useSearchMovies } from '@/features/movie-catalog';
import { useCinemaGroups } from '@/features/showtime';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';
import { GStarBadge } from '@/shared/ui/GStarBadge';
import { MobileDrawerNav } from './MobileDrawerNav';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const [query, setQuery] = useState('');
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const { data: searchResults = [] } = useSearchMovies(query);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), 300);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-[#343A40]/60 transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        data-side="right"
        data-open={visible ? 'true' : 'false'}
        className={`fixed right-0 top-0 z-10 flex h-[100dvh] w-[287px] max-w-[85vw] flex-col overscroll-contain bg-white shadow-2xl transition-transform duration-300 ease-out md:w-[346px] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3.5">
          <Link to={ROUTES.home} onClick={onClose}>
            <SafeImage src={GALAXY_ASSETS.logo} alt="CINEMAVERSE" className="h-9 w-auto object-contain" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2 border-b border-neutral-100 p-4">
          <div className="flex items-center gap-2 rounded border border-neutral-200 bg-neutral-50 px-3 py-2">
            <Search className="h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm phim..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          {query.trim().length > 0 && (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-neutral-100 bg-white p-1.5 text-xs">
              {searchResults.length === 0 ? (
                <p className="px-2 py-1 text-neutral-500">Không tìm thấy phim.</p>
              ) : (
                searchResults.slice(0, 5).map((movie) => (
                  <Link key={movie.id} to={`${ROUTES.movieDetail}/${movie.slug}`} onClick={onClose} className="block truncate rounded px-2 py-1.5 font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#F58020]">
                    {movie.name}
                  </Link>
                ))
              )}
            </div>
          )}
          <div className="pt-1">
            <button type="button" onClick={() => { onClose(); openAuthModal('register'); }}>
              <GStarBadge />
            </button>
          </div>
        </div>

        <MobileDrawerNav cinemaGroups={cinemaGroups} user={user} onNavigate={onClose} />

        <div className="border-t border-neutral-100 p-4">
          {user ? (
            <button type="button" onClick={() => { onClose(); confirmLogoutDialog(() => logoutMutation.mutate()); }} className="flex w-full items-center justify-center gap-2 rounded border border-red-200 py-2.5 text-sm font-bold text-red-600">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          ) : (
            <button type="button" onClick={() => { onClose(); openAuthModal('login'); }} className="flex w-full items-center justify-center gap-2 rounded bg-[#F58020] py-2.5 text-sm font-bold text-white">
              <User className="h-4 w-4" /> Đăng Nhập / G-Star
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
