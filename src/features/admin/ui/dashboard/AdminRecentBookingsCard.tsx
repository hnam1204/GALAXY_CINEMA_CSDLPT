import { Link } from 'react-router-dom';
import type { AdminRecentBooking } from '../../api/adminApiTypes';
import {
  ADM_TBODY_CLS, ADM_THEAD_CLS, AdminStatusBadge, AdminTableShell,
  OrderStatusBadge, formatCurrencyVN, formatDateVN,
} from '../kit';

export function AdminRecentBookingsCard({ bookings }: { bookings: AdminRecentBooking[] }) {
  return (
    <AdminTableShell>
      <div className="adm-border flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-sm font-extrabold uppercase">Đơn đặt vé gần đây</h2>
        <Link to="/admin/orders" className="text-xs font-bold text-[#034EA2] hover:underline">
          Xem tất cả đơn →
        </Link>
      </div>
      <table className="w-full text-left text-xs">
        <thead className={ADM_THEAD_CLS}>
          <tr>
            <th className="px-4 py-2.5">Mã vé</th>
            <th className="px-4 py-2.5">Phim &amp; Rạp</th>
            <th className="px-4 py-2.5">Suất chiếu</th>
            <th className="px-4 py-2.5">Tổng tiền</th>
            <th className="px-4 py-2.5">Trạng thái</th>
            <th className="px-4 py-2.5">Check-in</th>
          </tr>
        </thead>
        <tbody className={ADM_TBODY_CLS}>
          {bookings.length === 0 ? (
            <tr>
              <td colSpan={6} className="adm-muted px-4 py-6 text-center">Chưa có đơn đặt vé nào.</td>
            </tr>
          ) : (
            bookings.map((b) => (
              <tr key={b.id} className="adm-row transition-colors">
                <td className="px-4 py-2.5 font-mono font-bold">
                  <Link to={`/admin/orders?q=${encodeURIComponent(b.bookingCode)}`} className="text-[#034EA2] hover:underline">
                    {b.bookingCode}
                  </Link>
                </td>
                <td className="px-4 py-2.5">
                  <p className="font-semibold">{b.movieName}</p>
                  <p className="adm-muted text-[11px]">{b.cinemaName}</p>
                </td>
                <td className="adm-muted px-4 py-2.5 tabular-nums">{formatDateVN(b.showDate)} • {b.showTime}</td>
                <td className="px-4 py-2.5 font-bold tabular-nums text-[#F58020]">{formatCurrencyVN(b.totalAmount)}</td>
                <td className="px-4 py-2.5"><OrderStatusBadge status={b.status} /></td>
                <td className="px-4 py-2.5">
                  {b.checkedInAt ? (
                    <AdminStatusBadge label="Đã soát" tone="emerald" />
                  ) : (
                    <AdminStatusBadge label="Chưa soát" tone="neutral" dot={false} />
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </AdminTableShell>
  );
}
