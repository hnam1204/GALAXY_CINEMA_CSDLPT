import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ChevronDown, LogOut, ShieldCheck, Ticket, User } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { useAuthStore } from '../model/authStore';
import { confirmLogoutDialog } from '../model/confirmLogout';
import { useCurrentUser, useLogoutMutation } from '../model/useAuthQueries';

export function UserMenuDropdown() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal('login')}
        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#4A4A4A] transition-colors hover:text-[#F58020] sm:gap-1.5 sm:text-sm"
      >
        <User className="h-4 w-4 shrink-0" />
        <span>Đăng Nhập</span>
      </button>
    );
  }

  const isInternal = user.role === 'ADMIN' || user.role === 'STAFF';
  const portalPath = user.role === 'ADMIN' ? '/admin/dashboard' : '/admin/checkin';
  const roleBadgeClass = user.role === 'ADMIN' ? 'bg-[#034EA2] text-white' : 'bg-neutral-600 text-white';

  return (
    <div
      ref={containerRef}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setIsOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setIsOpen(false);
      }}
      className="relative block"
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs font-bold text-[#333333] transition hover:border-[#F58020] sm:gap-2 sm:px-3 sm:py-1.5"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F58020] text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[90px] truncate sm:max-w-[120px] xl:max-w-[150px]">{user.name}</span>
        {isInternal ? (
          <span className={`hidden rounded px-1.5 py-0.5 text-[10px] font-extrabold sm:inline ${roleBadgeClass}`}>
            {user.role}
          </span>
        ) : (
          <span className="hidden rounded bg-[#034EA2] px-1.5 py-0.5 text-[10px] text-white sm:inline">
            {user.stars} ★
          </span>
        )}
        <ChevronDown className={`h-3.5 w-3.5 text-neutral-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <div
        role="menu"
        className={`absolute right-0 top-full z-50 w-52 pt-2 transition-[opacity,transform] duration-200 ease-out ${
          isOpen
            ? 'pointer-events-auto visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible translate-y-1 opacity-0'
        }`}
      >
        <div className="rounded-[4px] border border-black/5 bg-white py-1.5 text-xs shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
          {isInternal ? (
            <Link
              to={portalPath}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#034EA2] hover:bg-blue-50"
            >
              <ShieldCheck className="h-4 w-4" /> Vào Cổng Quản Trị
            </Link>
          ) : (
            <>
              <Link
                to={ROUTES.member}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#F58020]"
              >
                <Award className="h-4 w-4" /> Tài khoản {user.tier}
              </Link>
              <Link
                to={`${ROUTES.member}?tab=tickets`}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#F58020]"
              >
                <Ticket className="h-4 w-4" /> Lịch sử đặt vé
              </Link>
            </>
          )}
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => { setIsOpen(false); confirmLogoutDialog(() => logoutMutation.mutate()); }}
            className="flex w-full items-center gap-2 border-t border-neutral-100 px-4 py-2.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
}
