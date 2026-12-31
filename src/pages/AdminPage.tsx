import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, QrCode, ShieldAlert, Sliders } from 'lucide-react';
import { AdminCatalogTab, AdminCheckinTab, AdminDashboardTab } from '@/features/admin';
import { useCurrentUser } from '@/features/auth';
import { Button } from '@/shared/ui/Button';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

type AdminTab = 'dashboard' | 'checkin' | 'catalog';

export default function AdminPage() {
  useDocumentMeta('Quản Trị Hệ Thống | CINEMAVERSE', 'Cổng quản trị và soát vé QR CINEMAVERSE.');
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) return <QueryLoadingState />;

  const isStaff = user && (user.role === 'ADMIN' || user.role === 'STAFF');
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="text-xl font-extrabold text-[#333333]">Không Có Quyền Truy Cập</h1>
        <p className="text-sm text-neutral-500">
          Khu vực này chỉ dành cho quản trị viên (ADMIN) hoặc nhân viên soát vé (STAFF).
        </p>
        <Link to={ROUTES.home} className="inline-block">
          <Button>Về Trang Chủ</Button>
        </Link>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Tổng quan KPI', icon: LayoutDashboard },
    { id: 'checkin', label: 'Soát vé QR', icon: QrCode },
    { id: 'catalog', label: 'Suất chiếu & Voucher', icon: Sliders, adminOnly: true },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <SectionHeading title="QUẢN TRỊ HỆ THỐNG CINEMAVERSE" />
        <span className="rounded bg-[#034ea2] px-3 py-1 text-xs font-bold text-white">
          {user.name} ({user.role})
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs
          .filter((t) => !t.adminOnly || user.role === 'ADMIN')
          .map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded px-4 py-2 text-xs font-bold transition ${
                tab === id
                  ? 'bg-[#f58020] text-white'
                  : 'border border-neutral-200 bg-white text-[#333333] hover:bg-neutral-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
      </div>

      {tab === 'dashboard' && <AdminDashboardTab isAdmin={user.role === 'ADMIN'} />}
      {tab === 'checkin' && <AdminCheckinTab role={user.role} />}
      {tab === 'catalog' && user.role === 'ADMIN' && <AdminCatalogTab />}
    </div>
  );
}
