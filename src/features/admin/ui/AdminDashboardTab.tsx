import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, CheckCircle2, DollarSign, Plus, QrCode, Ticket, Users } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/format';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminStats } from '../model/useAdminQueries';
import { AdminPaymentAlertsPanel } from './AdminPaymentAlertsPanel';
import { AdminRevenueChart } from './AdminRevenueChart';
import { AdminCatalogOverviewStrip } from './dashboard/AdminCatalogOverviewStrip';
import { AdminRecentBookingsCard } from './dashboard/AdminRecentBookingsCard';
import { AdminTopMoviesCard, AdminUpcomingShowtimesCard } from './dashboard/AdminTopMoviesAndShowtimes';

function formatVnTodayLabel(): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date());
}

export function AdminDashboardTab({ isAdmin, isDark = false }: { isAdmin: boolean; isDark?: boolean }) {
  const { data, isLoading, isError, refetch } = useAdminStats(true);

  if (isLoading) return <QueryLoadingState />;
  if (isError || !data) {
    return <QueryErrorState message="Không thể tải thống kê hệ thống." onRetry={() => refetch()} />;
  }

  const cardCls = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const quickBtn = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-100 hover:border-[#F58020]'
    : 'border-neutral-200 bg-white text-[#333333] hover:border-[#F58020]';

  const occ = data.todayOccupancy ?? { soldSeats: 0, totalCapacity: 0, ratePercent: 0 };
  const kpis = isAdmin
    ? [
        { label: 'Tổng doanh thu', value: formatCurrency(data.totalRevenue ?? 0), sub: `Hôm nay: ${formatCurrency(data.todayPaidRevenue ?? 0)}`, icon: DollarSign },
        { label: 'Đơn PAID & Combo F&B', value: String(data.paidBookingsCount), sub: `Hôm nay: ${data.todayPaidBookings ?? 0} · Combo ${data.revenueSplit7d?.comboSharePercent ?? 0}%`, icon: Ticket },
        { label: 'Lấp đầy ghế hôm nay', value: `${occ.ratePercent}%`, sub: `${occ.soldSeats}/${occ.totalCapacity} ghế đã bán`, icon: Users },
        { label: 'Đã soát & Cảnh báo mở', value: String(data.checkedInCount), sub: `Hôm nay: ${data.todayCheckins ?? 0} · Cảnh báo: ${data.openAlertsCount ?? 0}`, icon: CheckCircle2 },
      ]
    : [
        { label: 'Suất chiếu hôm nay', value: String(data.catalogSummary?.todayShowtimesCount ?? 0), sub: `${data.catalogSummary?.activeCinemasCount ?? 0} cụm rạp hoạt động`, icon: CalendarCheck },
        { label: 'Lấp đầy ghế hôm nay', value: `${occ.ratePercent}%`, sub: `${occ.soldSeats}/${occ.totalCapacity} ghế đã bán`, icon: Users },
        { label: 'Check-in hôm nay', value: String(data.todayCheckins ?? 0), sub: `Tổng vé đã soát: ${data.checkedInCount}`, icon: CheckCircle2 },
        { label: 'Cảnh báo thanh toán', value: String(data.openAlertsCount ?? 0), sub: `Đơn tạo hôm nay: ${data.todayBookingsCount}`, icon: AlertTriangle },
      ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Trung Tâm Điều Hành Cinema</h1>
          <p className={`text-xs font-medium capitalize ${muted}`}>{formatVnTodayLabel()} (UTC+7)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          {isAdmin ? (
            <>
              <Link to="/admin/movies" className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 transition-colors ${quickBtn}`}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Quản lý Phim</Link>
              <Link to="/admin/showtimes" className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 transition-colors ${quickBtn}`}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Lập lịch chiếu</Link>
              <Link to="/admin/catalog" className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 transition-colors ${quickBtn}`}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Combo &amp; Voucher</Link>
              <Link to="/admin/checkin" className="inline-flex items-center gap-1 rounded bg-[#034EA2] px-3 py-1.5 text-white hover:bg-[#023b7c]"><QrCode className="h-3.5 w-3.5" /> Soát vé QR</Link>
            </>
          ) : (
            <>
              <Link to="/admin/checkin" className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-1.5 text-white hover:bg-[#e07015]"><QrCode className="h-3.5 w-3.5" /> Soát vé QR</Link>
              <Link to="/admin/showtimes" className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 transition-colors ${quickBtn}`}>Xem lịch chiếu</Link>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className={`rounded-lg border p-4 shadow-xs ${cardCls}`}>
            <div className={`flex items-center justify-between text-xs ${muted}`}>
              <span>{label}</span>
              <Icon className="h-4 w-4 text-[#F58020]" />
            </div>
            <p className="mt-2 text-xl font-extrabold">{value}</p>
            <p className={`mt-1 text-[11px] font-semibold ${muted}`}>{sub}</p>
          </div>
        ))}
      </div>

      {isAdmin && data.catalogSummary && (
        <AdminCatalogOverviewStrip summary={data.catalogSummary} isDark={isDark} />
      )}

      {(data.openAlertsCount ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Có {data.openAlertsCount} cảnh báo thanh toán cần đối soát
            {isAdmin && (data.recentWebhooksErrorCount ?? 0) > 0 ? ` · ${data.recentWebhooksErrorCount} lỗi webhook 24h` : ''}
          </span>
          <Link to="/admin/alerts" className="rounded bg-red-600 px-3 py-1 font-bold text-white hover:bg-red-700">Mở trang Cảnh báo</Link>
        </div>
      )}

      {isAdmin && data.dailyRevenue7d && data.dailyRevenue7d.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AdminRevenueChart points={data.dailyRevenue7d} split={data.revenueSplit7d} isDark={isDark} />
          </div>
          <div className="lg:col-span-5">
            <AdminTopMoviesCard movies={data.topMovies7d ?? []} isDark={isDark} />
          </div>
        </div>
      )}

      <AdminUpcomingShowtimesCard showtimes={data.upcomingShowtimesToday ?? []} isDark={isDark} />
      {isAdmin && <AdminRecentBookingsCard bookings={data.recentBookings} isDark={isDark} />}
      <AdminPaymentAlertsPanel isAdmin={isAdmin} />
    </div>
  );
}
