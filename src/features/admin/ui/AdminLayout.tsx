import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Activity, ChevronRight, Menu, Moon, ShieldAlert, Sun } from 'lucide-react';
import { useCurrentUser, type MemberUser } from '@/features/auth';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { Button } from '@/shared/ui/Button';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { resolveAdminBreadcrumb } from '../model/adminNavConfig';
import { useAdminStats } from '../model/useAdminQueries';
import { useAdminTheme } from '../model/useAdminTheme';
import { AdminActivityDrawer } from './AdminActivityDrawer';
import { AdminSidebar } from './AdminSidebar';
import './kit/adminTheme.css';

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
  const isAdminUser = user?.role === 'ADMIN';
  const { data: stats } = useAdminStats(Boolean(isAdminUser));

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
  const crumb = resolveAdminBreadcrumb(location.pathname);
  const hasOpenAlerts = (stats?.openAlertsCount ?? 0) > 0;

  return (
    <div data-admin-theme={theme} className="flex min-h-screen">
      <AdminSidebar
        isAdmin={isAdmin}
        isDark={isDark}
        role={user.role}
        userName={user.name}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="adm-surface sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu quản trị"
              className="adm-subtle adm-row rounded-lg border p-1.5 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs">
              <span className="adm-muted hidden font-semibold sm:inline">Cổng Quản Trị</span>
              <ChevronRight className="adm-muted hidden h-3.5 w-3.5 shrink-0 sm:inline" />
              <span className="adm-muted hidden truncate font-semibold md:inline">{crumb.group}</span>
              <ChevronRight className="adm-muted hidden h-3.5 w-3.5 shrink-0 md:inline" />
              <span className="truncate font-extrabold">{crumb.page}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="adm-subtle adm-row relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors"
              >
                <Activity className="h-3.5 w-3.5 text-[#F58020]" />
                <span className="hidden sm:inline">Hoạt động</span>
                {hasOpenAlerts && <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Có cảnh báo mở" />}
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              className="adm-subtle adm-row inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors"
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-[#034EA2]" />}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
            <span className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold text-white ${isAdmin ? 'bg-[#034EA2]' : 'bg-slate-600'}`}>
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
