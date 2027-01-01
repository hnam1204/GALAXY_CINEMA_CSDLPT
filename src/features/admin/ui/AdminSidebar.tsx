import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, X } from 'lucide-react';
import { useLogoutMutation } from '@/features/auth';
import { ROUTES } from '@/shared/config/constants';
import { ADMIN_NAV_GROUPS } from '../model/adminNavConfig';

interface AdminSidebarProps {
  isAdmin: boolean;
  isDark: boolean;
  role: string;
  userName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({ isAdmin, isDark, role, userName, mobileOpen, onCloseMobile }: AdminSidebarProps) {
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();

  const shellBg = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-neutral-200 text-[#333333]';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const navInactive = isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-[#4A4A4A] hover:bg-neutral-100';

  const handleLogout = async () => {
    onCloseMobile();
    try {
      await logoutMutation.mutateAsync();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  const content = (
    <div className={`flex h-full flex-col justify-between border-r ${shellBg}`}>
      <div className="space-y-6 overflow-y-auto p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-extrabold tracking-wide text-[#F58020]">CINEMAVERSE</p>
            <p className={`text-[11px] font-semibold ${muted}`}>Cổng Quản Trị ({role})</p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu quản trị"
            className="rounded p-1.5 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Điều hướng quản trị" className="space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => {
            const visible = group.items.filter((item) => !item.adminOnly || isAdmin);
            if (visible.length === 0) return null;
            return (
              <div key={group.label} className="space-y-1">
                <p className={`px-2.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>{group.label}</p>
                {visible.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-bold transition-colors ${
                        isActive ? 'bg-[#F58020] text-white' : navInactive
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </div>

      <div className={`space-y-2 border-t p-4 ${isDark ? 'border-slate-800' : 'border-neutral-200'}`}>
        <p className="truncate text-xs font-bold">{userName}</p>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to={ROUTES.home}
            className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-2 text-[11px] font-bold transition-colors ${
              isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-neutral-300 text-[#034EA2] hover:bg-blue-50'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Trang khách
          </Link>
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => void handleLogout()}
            className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-2 text-[11px] font-bold transition-colors disabled:opacity-50 ${
              isDark
                ? 'border-red-900/60 bg-red-950/40 text-red-300 hover:bg-red-950/70'
                : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" /> Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside className="relative z-10 h-[100dvh] w-64 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
}
