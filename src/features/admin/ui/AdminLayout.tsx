import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Activity, Menu, Moon, ShieldAlert, Sun } from 'lucide-react';
import { useCurrentUser, type MemberUser } from '@/features/auth';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { Button } from '@/shared/ui/Button';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminTheme } from '../model/useAdminTheme';
import { AdminActivityDrawer } from './AdminActivityDrawer';
import { AdminSidebar } from './AdminSidebar';

export interface AdminOutletContext {
  user: MemberUser;
  isAdmin: boolean;
  isDark: boolean;
}

export function AdminLayout() {
  useDocumentMeta('Quản Trị Hệ Thống | CINEMAVERSE', 'Cổng quản trị và vận hành CINEMAVERSE.');
  const { data: user, isLoading } = useCurrentUser();
  const { theme, isDark, toggleTheme } = useAdminTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (isLoading) return <QueryLoadingState />;

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/admin/login?next=${next}`} replace />;
  }

  const isStaff = user.role === 'ADMIN' || user.role === 'STAFF';
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-lg space-y-4 px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="text-xl font-extrabold text-[#333333]">Không Có Quyền Truy Cập</h1>
        <p className="text-sm text-neutral-500">
          Khu vực này chỉ dành cho quản trị viên (ADMIN) hoặc nhân viên soát vé (STAFF).
        </p>
        <Link to={ROUTES.home} className="inline-block"><Button>Về Trang Chủ</Button></Link>
      </div>
    );
  }

  const isAdmin = user.role === 'ADMIN';
  const rootClass = isDark ? 'bg-slate-950 text-slate-100' : 'bg-[#F9F9F9] text-[#333333]';
  const topbarClass = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const iconBtn = isDark
    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
    : 'border-neutral-200 bg-white text-[#333333] hover:bg-neutral-100';

  return (
    <div data-admin-theme={theme} className={`flex min-h-screen ${rootClass}`}>
      <AdminSidebar
        isAdmin={isAdmin}
        isDark={isDark}
        role={user.role}
        userName={user.name}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`flex h-14 items-center justify-between gap-3 border-b px-4 ${topbarClass}`}>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu quản trị"
              className={`rounded border p-1.5 lg:hidden ${iconBtn}`}
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-extrabold tracking-wide">QUẢN TRỊ HỆ THỐNG CINEMAVERSE</span>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-bold transition-colors ${iconBtn}`}
              >
                <Activity className="h-3.5 w-3.5 text-[#F58020]" />
                <span className="hidden sm:inline">Hoạt động</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-bold transition-colors ${iconBtn}`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-[#034EA2]" />}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
            <span className="rounded bg-[#034EA2] px-2.5 py-1 text-xs font-bold text-white">
              {user.role}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet context={{ user, isAdmin, isDark } satisfies AdminOutletContext} />
        </main>
      </div>

      {isAdmin && <AdminActivityDrawer open={drawerOpen} isDark={isDark} onClose={() => setDrawerOpen(false)} />}
    </div>
  );
}
