import { Link } from 'react-router-dom';
import { X, Search, User, LogOut } from 'lucide-react';
import { useAuthStore, useCurrentUser, useLogoutMutation } from '@/features/auth';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

const MOBILE_LINKS = [
  { label: 'Phim Đang Chiếu', to: ROUTES.showing },
  { label: 'Phim Sắp Chiếu', to: ROUTES.comingSoon },
  { label: 'Góc Điện Ảnh', to: ROUTES.reviews },
  { label: 'Ưu Đãi & Sự Kiện', to: ROUTES.promotions },
  { label: 'Rạp / Giá Vé', to: ROUTES.cinemas },
  { label: 'Đặt Vé Nhanh', to: ROUTES.booking },
];

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3.5">
          <img src={GALAXY_ASSETS.logo} alt="Galaxy Cinema" className="h-8 w-auto" />
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 border-b border-neutral-100">
          <div className="flex items-center gap-2 rounded border border-neutral-200 bg-neutral-50 px-3 py-2">
            <Search className="h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Tìm phim, rạp..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
          {MOBILE_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className="block rounded px-3 py-2.5 text-sm font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#f58020]"
            >
              {item.label}
            </Link>
          ))}
          {user && (
            <Link
              to={ROUTES.member}
              onClick={onClose}
              className="block rounded px-3 py-2.5 text-sm font-semibold text-[#034ea2] hover:bg-blue-50"
            >
              Tài khoản {user.name} ({user.stars} ★)
            </Link>
          )}
        </nav>

        <div className="border-t border-neutral-100 p-4 space-y-3">
          {user ? (
            <button
              onClick={() => {
                logoutMutation.mutate();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded border border-red-200 py-2.5 text-sm font-bold text-red-600"
            >
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          ) : (
            <button
              onClick={() => {
                onClose();
                openAuthModal('login');
              }}
              className="flex w-full items-center justify-center gap-2 rounded bg-[#f58020] py-2.5 text-sm font-bold text-white"
            >
              <User className="h-4 w-4" />
              Đăng Nhập / G-Star
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
