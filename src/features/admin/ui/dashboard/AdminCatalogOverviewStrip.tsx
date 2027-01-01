import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2, CalendarDays, Film, Sliders } from 'lucide-react';
import type { AdminCatalogSummary } from '../../api/adminApiTypes';
import { formatNumberVN } from '../kit';

interface Props {
  summary: AdminCatalogSummary;
}

export function AdminCatalogOverviewStrip({ summary }: Props) {
  const items = [
    {
      to: '/admin/movies',
      label: 'Phim',
      value: `${formatNumberVN(summary.showingMoviesCount ?? 0)} đang chiếu`,
      sub: `${formatNumberVN(summary.comingSoonMoviesCount ?? 0)} phim sắp chiếu`,
      icon: Film,
    },
    {
      to: '/admin/cinemas',
      label: 'Cụm rạp & Phòng',
      value: `${formatNumberVN(summary.activeCinemasCount)} cụm rạp`,
      sub: `${formatNumberVN(summary.totalRoomsCount ?? 0)} phòng chiếu`,
      icon: Building2,
    },
    {
      to: '/admin/showtimes',
      label: 'Suất chiếu hôm nay',
      value: `${formatNumberVN(summary.todayShowtimesCount)} suất mở`,
      sub: 'Quản lý & lập lịch hàng loạt',
      icon: CalendarDays,
    },
    {
      to: '/admin/catalog',
      label: 'Combo & Voucher',
      value: `${formatNumberVN(summary.activeCombosCount ?? 0)} combo`,
      sub: `${formatNumberVN(summary.activePublicVouchersCount ?? 0)} voucher công khai`,
      icon: Sliders,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ to, label, value, sub, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="adm-surface group rounded-xl border p-3.5 transition-colors hover:border-[#034EA2]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="adm-muted inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
              <Icon className="h-3.5 w-3.5 text-[#034EA2]" />
              {label}
            </span>
            <ArrowUpRight className="adm-muted h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F58020]" />
          </div>
          <p className="mt-2 text-sm font-extrabold tabular-nums">{value}</p>
          <p className="adm-muted mt-0.5 text-[11px] tabular-nums">{sub}</p>
        </Link>
      ))}
    </div>
  );
}
