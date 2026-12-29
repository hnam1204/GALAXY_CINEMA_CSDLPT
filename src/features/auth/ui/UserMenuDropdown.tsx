import { Link } from 'react-router-dom';
import { Award, ChevronDown, LogOut, ShieldCheck, Ticket, User } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { useAuthStore } from '../model/authStore';
import { useCurrentUser, useLogoutMutation } from '../model/useAuthQueries';

export function UserMenuDropdown() {
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal('login')}
        className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[#4a4a4a] hover:text-[#f58020]"
      >
        <User className="h-4 w-4" />
        <span>Đăng Nhập</span>
      </button>
    );
  }

  return (
    <div className="group relative hidden sm:block">
      <button
        type="button"
        className="flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-[#333333] hover:border-[#f58020]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f58020] text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[100px] truncate">{user.name}</span>
        <span className="rounded bg-[#034ea2] px-1.5 py-0.5 text-[10px] text-white">
          {user.stars} ★
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
      </button>

      <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute right-0 top-full pt-2 z-50 w-52">
        <div className="rounded-md border border-neutral-100 bg-white py-1.5 shadow-xl text-xs">
          <Link
            to={ROUTES.member}
            className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#f58020]"
          >
            <Award className="h-4 w-4" /> Tài khoản {user.tier}
          </Link>
          <Link
            to={`${ROUTES.member}?tab=tickets`}
            className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#333333] hover:bg-orange-50 hover:text-[#f58020]"
          >
            <Ticket className="h-4 w-4" /> Lịch sử đặt vé
          </Link>
          {(user.role === 'ADMIN' || user.role === 'STAFF') && (
            <Link
              to={ROUTES.admin}
              className="flex items-center gap-2 px-4 py-2.5 font-semibold text-[#034ea2] hover:bg-blue-50"
            >
              <ShieldCheck className="h-4 w-4" /> Quản trị hệ thống
            </Link>
          )}
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="flex w-full items-center gap-2 border-t border-neutral-100 px-4 py-2.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
}
