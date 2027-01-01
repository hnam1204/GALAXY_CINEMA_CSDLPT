import { Link } from 'react-router-dom';
import { formatBookingStatusVi } from '@/shared/feedback';
import { formatCurrency } from '@/shared/lib/format';
import type { AdminRecentBooking } from '../../api/adminApiTypes';

const STATUS_STYLE: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PENDING: 'bg-amber-50 text-amber-700',
  EXPIRED: 'bg-neutral-100 text-neutral-500',
  CANCELLED: 'bg-red-50 text-red-600',
  REFUNDED: 'bg-purple-50 text-purple-700',
};

interface Props {
  bookings: AdminRecentBooking[];
  isDark: boolean;
}

export function AdminRecentBookingsCard({ bookings, isDark }: Props) {
  const cardCls = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const headCls = isDark ? 'bg-slate-800/70 text-slate-300' : 'bg-neutral-50 text-neutral-600';
  const divCls = isDark ? 'divide-slate-800' : 'divide-neutral-100';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';

  return (
    <div className={`overflow-hidden rounded-lg border shadow-xs ${cardCls}`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 ${isDark ? 'border-slate-800' : 'border-neutral-100'}`}>
        <h2 className="text-sm font-extrabold uppercase">Đơn đặt vé gần đây</h2>
        <Link to="/admin/orders" className="text-xs font-bold text-[#034EA2] hover:underline">
          Xem tất cả đơn →
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className={headCls}>
            <tr>
              <th className="px-4 py-2.5">Mã vé</th>
              <th className="px-4 py-2.5">Phim &amp; Rạp</th>
              <th className="px-4 py-2.5">Suất chiếu</th>
              <th className="px-4 py-2.5">Tổng tiền</th>
              <th className="px-4 py-2.5">Trạng thái</th>
              <th className="px-4 py-2.5">Check-in</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${divCls}`}>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={6} className={`px-4 py-6 text-center ${muted}`}>Chưa có đơn đặt vé nào.</td>
              </tr>
            ) : (
              bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5 font-bold">
                    <Link to={`/admin/orders?q=${encodeURIComponent(b.bookingCode)}`} className="text-[#034EA2] hover:underline">
                      {b.bookingCode}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-semibold">{b.movieName}</p>
                    <p className={muted}>{b.cinemaName}</p>
                  </td>
                  <td className={`px-4 py-2.5 ${muted}`}>{b.showTime} • {b.showDate}</td>
                  <td className="px-4 py-2.5 font-bold text-[#F58020]">{formatCurrency(b.totalAmount)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded px-2 py-0.5 font-bold ${STATUS_STYLE[b.status] || 'bg-neutral-100 text-neutral-600'}`}>
                      {formatBookingStatusVi(b.status)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {b.checkedInAt ? (
                      <span className="font-semibold text-emerald-600">Đã soát</span>
                    ) : (
                      <span className={muted}>Chưa soát</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
