import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useCinemaGroups } from '@/features/showtime';
import { ApiError } from '@/shared/api/httpClient';
import { formatBookingStatusVi, mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { formatCurrency, formatDateShort } from '@/shared/lib/format';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { buildAdminOrdersExportUrl, type OrderStatusFilter } from '../../api/adminOrdersApi';
import { useAdminOrders } from '../../model/useAdminOrdersQueries';
import { useAdminMovies } from '../../model/useAdminQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import { AdminOrderDetailModal } from './AdminOrderDetailModal';

const STATUS_CHIPS: { id: OrderStatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Tất cả' }, { id: 'PAID', label: 'Đã thanh toán' },
  { id: 'PENDING', label: 'Chờ thanh toán' }, { id: 'CANCELLED', label: 'Đã hủy' },
  { id: 'EXPIRED', label: 'Hết hạn' }, { id: 'REFUNDED', label: 'Đã hoàn' },
];

export function AdminOrdersView({ isAdmin }: { isAdmin: boolean }) {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatusFilter>('ALL');
  const [cinemaId, setCinemaId] = useState('');
  const [movieId, setMovieId] = useState('');
  const [dateFrom, setDateFrom] = useState(''); const [dateTo, setDateTo] = useState('');
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [showExtraCols, setShowExtraCols] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: movies = [] } = useAdminMovies(isAdmin);
  const cinemas = cinemaGroups.flatMap((g) => g.cinemas);
  const { data, isLoading, isError, error, refetch } = useAdminOrders({
    page, limit: 20, status, cinemaId: cinemaId || undefined, movieId: movieId || undefined,
    dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, q: q.trim() || undefined,
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const url = buildAdminOrdersExportUrl({ status, cinemaId: cinemaId || undefined, movieId: movieId || undefined, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, q: q.trim() || undefined });
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
        throw new ApiError(res.status, json?.error?.message || 'Không thể xuất file CSV.', json?.error?.code || 'INTERNAL_ERROR');
      }
      const objUrl = URL.createObjectURL(await res.blob());
      const a = document.createElement('a'); a.href = objUrl; a.download = 'cinemaverse-orders.csv'; a.click(); URL.revokeObjectURL(objUrl);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã tải xuống file CSV đối soát.' });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    } finally { setExporting(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="QUẢN LÝ ĐƠN HÀNG" as="h1" />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
            <input type="checkbox" checked={showExtraCols} onChange={(e) => setShowExtraCols(e.target.checked)} className="accent-[#F58020]" />
            Tùy chỉnh cột
          </label>
          {isAdmin && (
            <button type="button" disabled={exporting} onClick={() => void handleExportCsv()} className="inline-flex items-center gap-1.5 rounded bg-[#034EA2] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#023b7c] disabled:opacity-50">
              <Download className="h-3.5 w-3.5" /> {exporting ? 'Đang xuất...' : 'Xuất CSV'}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_CHIPS.map((chip) => {
          const count = data?.statusCounts?.[chip.id] ?? 0;
          return (
            <button key={chip.id} type="button" onClick={() => { setStatus(chip.id); setPage(1); }}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${status === chip.id ? 'bg-[#F58020] text-white' : 'border border-neutral-200 bg-white text-[#4A4A4A] hover:bg-neutral-50'}`}>
              {chip.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Mã GLX / SĐT / Email..." className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333] outline-none focus:border-[#F58020]" />
        <select aria-label="Lọc theo rạp" value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]">
          <option value="">Tất cả rạp</option>
          {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {isAdmin && (
          <select aria-label="Lọc theo phim" value={movieId} onChange={(e) => { setMovieId(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]">
            <option value="">Tất cả phim</option>
            {movies.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        )}
        <input type="date" aria-label="Từ ngày" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
        <input type="date" aria-label="Đến ngày" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
      </div>

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <QueryEmptyState message="Không có đơn hàng nào khớp bộ lọc." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white text-[#333333]">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Mã vé</th>
                  <th className="px-3 py-2.5">Phim &amp; Rạp</th>
                  <th className="px-3 py-2.5">Suất &amp; Ghế</th>
                  {showExtraCols && <th className="px-3 py-2.5">Phòng</th>}
                  {isAdmin && <th className="px-3 py-2.5">Tổng tiền</th>}
                  {isAdmin && showExtraCols && <th className="px-3 py-2.5">Giảm giá</th>}
                  <th className="px-3 py-2.5">Trạng thái</th>
                  {showExtraCols && <th className="px-3 py-2.5">Check-in</th>}
                  <th className="px-3 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/70">
                    <td className="px-3 py-2.5 font-bold text-[#034EA2]">{item.bookingCode}</td>
                    <td className="px-3 py-2.5"><p className="font-semibold">{item.movieName}</p><p className="text-neutral-500">{item.cinemaName}</p></td>
                    <td className="px-3 py-2.5"><p>{item.showTime} · {formatDateShort(item.showDate)}</p><p className="font-semibold text-[#034EA2]">{item.seats.join(', ') || '—'}</p></td>
                    {showExtraCols && <td className="px-3 py-2.5">{item.roomName}</td>}
                    {isAdmin && <td className="px-3 py-2.5 font-bold text-[#F58020]">{formatCurrency(item.totalAmount ?? 0)}</td>}
                    {isAdmin && showExtraCols && <td className="px-3 py-2.5 text-emerald-700">{formatCurrency(item.discountAmount ?? 0)}</td>}
                    <td className="px-3 py-2.5 font-bold">{formatBookingStatusVi(item.status)}</td>
                    {showExtraCols && <td className="px-3 py-2.5">{item.checkedInAt ? 'Đã soát' : 'Chưa soát'}</td>}
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" onClick={() => setSelectedCode(item.bookingCode)} className="rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">Chi tiết</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}
      <AdminOrderDetailModal bookingCode={selectedCode} isAdmin={isAdmin} onClose={() => setSelectedCode(null)} />
    </div>
  );
}
