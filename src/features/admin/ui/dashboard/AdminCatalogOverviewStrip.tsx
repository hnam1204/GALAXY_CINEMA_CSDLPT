import { Link } from 'react-router-dom';
import { Building2, CalendarDays, Film, Sliders } from 'lucide-react';
import type { AdminCatalogSummary } from '../../api/adminApiTypes';

interface Props {
  summary: AdminCatalogSummary;
  isDark: boolean;
}

export function AdminCatalogOverviewStrip({ summary, isDark }: Props) {
  const cardCls = isDark
    ? 'border-slate-800 bg-slate-900 text-slate-100 hover:border-[#F58020]'
    : 'border-neutral-200 bg-white text-[#333333] hover:border-[#F58020]';
  const subCls = isDark ? 'text-slate-400' : 'text-neutral-500';

  const items = [
    {
      to: '/admin/movies',
      label: 'Phim',
      value: `${summary.showingMoviesCount ?? 0} đang chiếu`,
      sub: `${summary.comingSoonMoviesCount ?? 0} phim sắp chiếu`,
      icon: Film,
    },
    {
      to: '/admin/cinemas',
      label: 'Cụm rạp & Phòng',
      value: `${summary.activeCinemasCount} cụm rạp`,
      sub: `${summary.totalRoomsCount ?? 0} phòng chiếu`,
      icon: Building2,
    },
    {
      to: '/admin/showtimes',
      label: 'Suất chiếu hôm nay',
      value: `${summary.todayShowtimesCount} suất mở`,
      sub: 'Quản lý & lập lịch hàng loạt',
      icon: CalendarDays,
    },
    {
      to: '/admin/catalog',
      label: 'Combo & Voucher',
      value: `${summary.activeCombosCount ?? 0} combo`,
      sub: `${summary.activePublicVouchersCount ?? 0} voucher công khai`,
      icon: Sliders,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ to, label, value, sub, icon: Icon }) => (
        <Link key={to} to={to} className={`rounded-lg border p-3.5 transition-colors ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wide ${subCls}`}>{label}</span>
            <Icon className="h-4 w-4 shrink-0 text-[#034EA2]" />
          </div>
          <p className="mt-1.5 text-base font-extrabold">{value}</p>
          <p className={`mt-0.5 text-[11px] ${subCls}`}>{sub}</p>
        </Link>
      ))}
    </div>
  );
}
