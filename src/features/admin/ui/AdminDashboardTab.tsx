import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, CheckCircle2, DollarSign, Ticket } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/format';
import { formatBookingStatusVi } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminStats } from '../model/useAdminQueries';
import { AdminPaymentAlertsPanel } from './AdminPaymentAlertsPanel';
import { AdminRevenueChart } from './AdminRevenueChart';

const STATUS_STYLE: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PENDING: 'bg-amber-50 text-amber-700',
  EXPIRED: 'bg-neutral-100 text-neutral-500',
  CANCELLED: 'bg-red-50 text-red-600',
  REFUNDED: 'bg-purple-50 text-purple-700',
};

export function AdminDashboardTab({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading, isError, refetch } = useAdminStats(true);

  if (isLoading) return <QueryLoadingState />;
  if (isError || !data) {
    return <QueryErrorState message="Không thể tải thống kê hệ thống." onRetry={() => refetch()} />;
  }

  const kpis = [
    ...(isAdmin && data.totalRevenue != null
      ? [{ label: 'Tổng doanh thu', value: formatCurrency(data.totalRevenue), sub: `Hôm nay: ${formatCurrency(data.todayPaidRevenue ?? 0)}`, icon: DollarSign }] : []),
    { label: 'Đơn đã thanh toán', value: String(data.paidBookingsCount), sub: isAdmin ? `Hôm nay: ${data.todayPaidBookings ?? 0}` : undefined, icon: Ticket },
    { label: 'Đơn tạo hôm nay', value: String(data.todayBookingsCount), sub: `Check-in hôm nay: ${data.todayCheckins ?? 0}`, icon: CalendarCheck },
    { label: 'Vé đã soát (Check-in)', value: String(data.checkedInCount), sub: `Cảnh báo mở: ${data.openAlertsCount ?? 0}`, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {kpis.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333] shadow-xs">
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{label}</span>
              <Icon className="h-4 w-4 text-[#f58020]" />
            </div>
            <p className="mt-2 text-xl font-extrabold text-[#333333]">{value}</p>
            {sub && <p className="mt-1 text-[11px] font-semibold text-neutral-500">{sub}</p>}
          </div>
        ))}
      </div>

      {(data.openAlertsCount ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Có {data.openAlertsCount} cảnh báo thanh toán cần đối soát
            {isAdmin && (data.recentWebhooksErrorCount ?? 0) > 0 ? ` · ${data.recentWebhooksErrorCount} lỗi webhook trong 24h` : ''}
          </span>
          <Link to="/admin/alerts" className="rounded bg-red-600 px-3 py-1 font-bold text-white hover:bg-red-700">
            Mở trang Cảnh báo
          </Link>
        </div>
      )}

      {isAdmin && data.dailyRevenue7d && data.dailyRevenue7d.length > 0 && (
        <AdminRevenueChart points={data.dailyRevenue7d} />
      )}

      {isAdmin && <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white text-[#333333]">
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3">Mã vé</th>
              <th className="px-4 py-3">Phim &amp; Rạp</th>
              <th className="px-4 py-3">Suất chiếu</th>
              <th className="px-4 py-3">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Check-in</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.recentBookings.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-bold text-[#034ea2]">{b.bookingCode}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#333333]">{b.movieName}</p>
                  <p className="text-neutral-500">{b.cinemaName}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{b.showTime} • {b.showDate}</td>
                <td className="px-4 py-3 font-bold text-[#f58020]">{formatCurrency(b.totalAmount)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-0.5 font-bold ${STATUS_STYLE[b.status] || 'bg-neutral-100'}`}>
                    {formatBookingStatusVi(b.status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-neutral-600">
                  {b.checkedInAt ? <span className="font-semibold text-emerald-600">Đã soát</span> : <span className="text-neutral-400">Chưa soát</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
      <AdminPaymentAlertsPanel isAdmin={isAdmin} />
    </div>
  );
}
