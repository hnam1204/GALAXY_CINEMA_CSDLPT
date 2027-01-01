import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, CheckCircle2, DollarSign, Plus, QrCode, Ticket, Users } from 'lucide-react';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminStats } from '../model/useAdminQueries';
import { AdminPaymentAlertsPanel } from './AdminPaymentAlertsPanel';
import { AdminRevenueChart } from './AdminRevenueChart';
import { AdminCatalogOverviewStrip } from './dashboard/AdminCatalogOverviewStrip';
import { AdminRecentBookingsCard } from './dashboard/AdminRecentBookingsCard';
import { AdminTopMoviesCard, AdminUpcomingShowtimesCard } from './dashboard/AdminTopMoviesAndShowtimes';
import { ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, AdminPageHeader, formatCurrencyVN, formatNumberVN } from './kit';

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

  const occ = data.todayOccupancy ?? { soldSeats: 0, totalCapacity: 0, ratePercent: 0 };
  const alertsCount = data.openAlertsCount ?? 0;
  const kpis = isAdmin
    ? [
        { label: 'Tổng doanh thu', value: formatCurrencyVN(data.totalRevenue ?? 0), sub: `Hôm nay: ${formatCurrencyVN(data.todayPaidRevenue ?? 0)}`, icon: DollarSign, box: 'bg-orange-500/15 text-[#F58020]' },
        { label: 'Đơn PAID & Combo F&B', value: formatNumberVN(data.paidBookingsCount), sub: `Hôm nay: ${formatNumberVN(data.todayPaidBookings ?? 0)} · Combo ${data.revenueSplit7d?.comboSharePercent ?? 0}%`, icon: Ticket, box: 'bg-blue-500/15 text-[#034EA2]' },
        { label: 'Lấp đầy ghế hôm nay', value: `${occ.ratePercent}%`, sub: `${formatNumberVN(occ.soldSeats)} / ${formatNumberVN(occ.totalCapacity)} ghế đã bán`, icon: Users, box: 'bg-indigo-500/15 text-indigo-500', progress: occ.ratePercent },
        { label: 'Đã soát & Cảnh báo mở', value: formatNumberVN(data.checkedInCount), sub: `Hôm nay: ${formatNumberVN(data.todayCheckins ?? 0)} · Cảnh báo: ${formatNumberVN(alertsCount)}`, icon: CheckCircle2, box: alertsCount > 0 ? 'bg-red-500/15 text-red-500' : 'bg-emerald-500/15 text-emerald-500' },
      ]
    : [
        { label: 'Suất chiếu hôm nay', value: formatNumberVN(data.catalogSummary?.todayShowtimesCount ?? 0), sub: `${formatNumberVN(data.catalogSummary?.activeCinemasCount ?? 0)} cụm rạp hoạt động`, icon: CalendarCheck, box: 'bg-blue-500/15 text-[#034EA2]' },
        { label: 'Lấp đầy ghế hôm nay', value: `${occ.ratePercent}%`, sub: `${formatNumberVN(occ.soldSeats)} / ${formatNumberVN(occ.totalCapacity)} ghế đã bán`, icon: Users, box: 'bg-indigo-500/15 text-indigo-500', progress: occ.ratePercent },
        { label: 'Check-in hôm nay', value: formatNumberVN(data.todayCheckins ?? 0), sub: `Tổng vé đã soát: ${formatNumberVN(data.checkedInCount)}`, icon: CheckCircle2, box: 'bg-emerald-500/15 text-emerald-500' },
        { label: 'Cảnh báo thanh toán', value: formatNumberVN(alertsCount), sub: `Đơn tạo hôm nay: ${formatNumberVN(data.todayBookingsCount)}`, icon: AlertTriangle, box: alertsCount > 0 ? 'bg-red-500/15 text-red-500' : 'bg-amber-500/15 text-amber-500' },
      ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Trung Tâm Điều Hành Cinema"
        description={`${formatVnTodayLabel()} (UTC+7)`}
        actions={isAdmin ? (
          <>
            <Link to="/admin/movies" className={ADM_BTN_OUTLINE}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Quản lý Phim</Link>
            <Link to="/admin/showtimes" className={ADM_BTN_OUTLINE}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Lập lịch chiếu</Link>
            <Link to="/admin/catalog" className={ADM_BTN_OUTLINE}><Plus className="h-3.5 w-3.5 text-[#F58020]" /> Combo &amp; Voucher</Link>
            <Link to="/admin/checkin" className={ADM_BTN_NAVY}><QrCode className="h-3.5 w-3.5" /> Soát vé QR</Link>
          </>
        ) : (
          <>
            <Link to="/admin/checkin" className={ADM_BTN_PRIMARY}><QrCode className="h-3.5 w-3.5" /> Soát vé QR</Link>
            <Link to="/admin/showtimes" className={ADM_BTN_OUTLINE}>Xem lịch chiếu</Link>
          </>
        )}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, box, progress }) => (
          <div key={label} className="adm-surface rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="adm-muted text-xs font-semibold">{label}</span>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${box}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-xl font-extrabold tabular-nums">{value}</p>
            <p className="adm-muted mt-1 text-[11px] font-medium tabular-nums">{sub}</p>
            {progress !== undefined && (
              <div className="adm-subtle mt-2 h-1.5 w-full overflow-hidden rounded-full">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(100, progress)}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {isAdmin && data.catalogSummary && <AdminCatalogOverviewStrip summary={data.catalogSummary} />}

      {alertsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-600">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Có {formatNumberVN(alertsCount)} cảnh báo thanh toán cần đối soát
            {isAdmin && (data.recentWebhooksErrorCount ?? 0) > 0 ? ` · ${formatNumberVN(data.recentWebhooksErrorCount ?? 0)} lỗi webhook 24h` : ''}
          </span>
          <Link to="/admin/alerts" className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700">Mở trang Cảnh báo</Link>
        </div>
      )}

      {isAdmin && data.dailyRevenue7d && data.dailyRevenue7d.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7"><AdminRevenueChart points={data.dailyRevenue7d} split={data.revenueSplit7d} isDark={isDark} /></div>
          <div className="lg:col-span-5"><AdminTopMoviesCard movies={data.topMovies7d ?? []} /></div>
        </div>
      )}

      <AdminUpcomingShowtimesCard showtimes={data.upcomingShowtimesToday ?? []} />
      {isAdmin && <AdminRecentBookingsCard bookings={data.recentBookings} />}
      <AdminPaymentAlertsPanel isAdmin={isAdmin} />
    </div>
  );
}
