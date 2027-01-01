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

  const handleLogout = async () => {
    onCloseMobile();
    try {
      await logoutMutation.mutateAsync();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  const content = (
    <div className="adm-surface flex h-[100dvh] flex-col border-r">
      <div className="adm-border flex h-14 shrink-0 items-center justify-between border-b px-4">
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-wide text-[#F58020]">CINEMAVERSE</p>
          <p className="adm-muted text-[11px] font-semibold">Cổng Quản Trị ({role})</p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng menu quản trị"
          className="adm-row rounded-md p-1.5 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-3.5 overflow-y-auto px-3 py-3">
        {ADMIN_NAV_GROUPS.map((group) => {
          const visible = group.items.filter((item) => !item.adminOnly || isAdmin);
          if (visible.length === 0) return null;
          return (
            <div key={group.label} className="space-y-0.5">
              <p className="adm-muted px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider">{group.label}</p>
              {visible.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg border-l-[3px] px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? 'border-[#F58020] bg-[#F58020]/12 text-[#F58020]'
                        : 'adm-row border-transparent'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      <div className="adm-border shrink-0 space-y-2 border-t px-3 py-3">
        <p className="truncate px-1 text-xs font-bold">{userName}</p>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to={ROUTES.home}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
              isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-[#034EA2] hover:bg-blue-50'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Trang khách
          </Link>
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => void handleLogout()}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors disabled:opacity-50 ${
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
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]" onClick={onCloseMobile} />
          <aside className="relative z-10 h-[100dvh] w-64 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
}
