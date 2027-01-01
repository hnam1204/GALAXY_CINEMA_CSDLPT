import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useCinemaGroups } from '@/features/showtime';
import { ApiError } from '@/shared/api/httpClient';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { buildAdminOrdersExportUrl, type OrderStatusFilter } from '../../api/adminOrdersApi';
import { useAdminOrders } from '../../model/useAdminOrdersQueries';
import { useAdminMovies } from '../../model/useAdminQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS,
  AdminEmptyState, AdminPageHeader, AdminStatusBadge, AdminTableShell, OrderStatusBadge,
  formatCurrencyVN, formatDateVN, formatNumberVN,
} from '../kit';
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
  const [cinemaId, setCinemaId] = useState(''); const [movieId, setMovieId] = useState('');
  const [dateFrom, setDateFrom] = useState(''); const [dateTo, setDateTo] = useState('');
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [showExtraCols, setShowExtraCols] = useState(false); const [exporting, setExporting] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const { data: cinemaGroups = [] } = useCinemaGroups(); const { data: movies = [] } = useAdminMovies(isAdmin);
  const cinemas = cinemaGroups.flatMap((g) => g.cinemas);
  const filters = { status, cinemaId: cinemaId || undefined, movieId: movieId || undefined, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, q: q.trim() || undefined };
  const { data, isLoading, isError, error, refetch } = useAdminOrders({ page, limit: 20, ...filters });
  const hasFilters = Boolean(cinemaId || movieId || dateFrom || dateTo || q.trim() || status !== 'ALL');
  const resetFilters = () => { setStatus('ALL'); setCinemaId(''); setMovieId(''); setDateFrom(''); setDateTo(''); setQ(''); setPage(1); };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch(buildAdminOrdersExportUrl(filters), { credentials: 'include' });
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
        throw new ApiError(res.status, json?.error?.message || 'Không thể xuất file CSV.', json?.error?.code || 'INTERNAL_ERROR');
      }
      const objUrl = URL.createObjectURL(await res.blob());
      const a = document.createElement('a'); a.href = objUrl; a.download = 'cinemaverse-orders.csv'; a.click(); URL.revokeObjectURL(objUrl);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã tải xuống file CSV đối soát.' });
    } catch (err) { useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message }); }
    finally { setExporting(false); }
  };

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Quản Lý Đơn Hàng"
        description="Tra cứu toàn bộ đơn vé, kiểm soát hủy/hoàn vé và xuất CSV đối soát."
        badge={data ? `${formatNumberVN(data.total)} đơn` : undefined}
        actions={
          <>
            <button type="button" onClick={() => setShowExtraCols((v) => !v)} className={`${ADM_BTN_OUTLINE} ${showExtraCols ? 'border-[#F58020] text-[#F58020]' : ''}`}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> {showExtraCols ? 'Thu gọn cột' : 'Tùy chỉnh cột'}
            </button>
            {isAdmin && (
              <button type="button" disabled={exporting} onClick={() => void handleExportCsv()} className={ADM_BTN_NAVY}>
                <Download className="h-3.5 w-3.5" /> {exporting ? 'Đang xuất...' : 'Xuất CSV'}
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {STATUS_CHIPS.map((chip) => (
          <button key={chip.id} type="button" onClick={() => { setStatus(chip.id); setPage(1); }}
            className={`rounded-full px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${status === chip.id ? 'bg-[#F58020] text-white' : 'adm-surface border'}`}>
            {chip.label} ({formatNumberVN(data?.statusCounts?.[chip.id] ?? 0)})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <input type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Mã GLX / SĐT / Email..." aria-label="Tìm đơn hàng" className={ADM_INPUT_CLS} />
        <select aria-label="Lọc theo rạp" value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setPage(1); }} className={ADM_SELECT_CLS}>
          <option value="">Tất cả rạp</option>
          {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {isAdmin && (
          <select aria-label="Lọc theo phim" value={movieId} onChange={(e) => { setMovieId(e.target.value); setPage(1); }} className={ADM_SELECT_CLS}>
            <option value="">Tất cả phim</option>
            {movies.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        )}
        <input type="date" aria-label="Từ ngày" title="Từ ngày" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className={ADM_INPUT_CLS} />
        <input type="date" aria-label="Đến ngày" title="Đến ngày" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className={ADM_INPUT_CLS} />
        {hasFilters && <button type="button" onClick={resetFilters} className={ADM_BTN_OUTLINE}><RotateCcw className="h-3.5 w-3.5" /> Đặt lại</button>}
      </div>

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <AdminEmptyState message="Không có đơn hàng nào khớp bộ lọc." />
      ) : (
        <>
          <AdminTableShell>
            <table className="w-full text-left text-xs">
              <thead className={ADM_THEAD_CLS}>
                <tr>
                  <th className="px-4 py-3">Mã vé</th><th className="px-4 py-3">Phim &amp; Rạp</th><th className="px-4 py-3">Suất &amp; Ghế</th>
                  {showExtraCols && <th className="px-4 py-3">Phòng</th>}
                  {isAdmin && <th className="px-4 py-3">Tổng tiền</th>}
                  {isAdmin && showExtraCols && <th className="px-4 py-3">Giảm giá</th>}
                  <th className="px-4 py-3">Trạng thái</th>
                  {showExtraCols && <th className="px-4 py-3">Check-in</th>}
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className={ADM_TBODY_CLS}>
                {data.items.map((item) => (
                  <tr key={item.id} className="adm-row transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-[#034EA2]">{item.bookingCode}</td>
                    <td className="px-4 py-3"><p className="font-semibold">{item.movieName}</p><p className="adm-muted text-[11px]">{item.cinemaName}</p></td>
                    <td className="px-4 py-3">
                      <p className="tabular-nums">{formatDateVN(item.showDate)} · {item.showTime}</p>
                      <div className="mt-1 flex flex-wrap gap-1">{item.seats.length > 0 ? item.seats.map((s) => <span key={s} className="adm-badge-blue rounded px-1.5 py-0.5 font-mono text-[10px] font-bold">{s}</span>) : <span className="adm-muted">—</span>}</div>
                    </td>
                    {showExtraCols && <td className="px-4 py-3">{item.roomName}</td>}
                    {isAdmin && <td className="px-4 py-3 font-bold tabular-nums text-[#F58020]">{formatCurrencyVN(item.totalAmount ?? 0)}</td>}
                    {isAdmin && showExtraCols && <td className="px-4 py-3 tabular-nums text-emerald-600">{formatCurrencyVN(item.discountAmount ?? 0)}</td>}
                    <td className="px-4 py-3"><OrderStatusBadge status={item.status} /></td>
                    {showExtraCols && <td className="px-4 py-3"><AdminStatusBadge label={item.checkedInAt ? 'Đã soát' : 'Chưa soát'} tone={item.checkedInAt ? 'emerald' : 'neutral'} dot={false} /></td>}
                    <td className="px-4 py-3 text-right"><button type="button" onClick={() => setSelectedCode(item.bookingCode)} className="rounded-lg border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-[#034EA2]/10">Chi tiết</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableShell>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}
      <AdminOrderDetailModal bookingCode={selectedCode} isAdmin={isAdmin} onClose={() => setSelectedCode(null)} />
    </div>
  );
}
