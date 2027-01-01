import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, RotateCcw, ShieldAlert } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminShowtimeRecord } from '../../api/adminCatalogApi';
import { useAdminCinemasList, useAdminShowtimesPaged, useUpdateShowtimeStatusMutation } from '../../model/useAdminCatalogQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS,
  AdminEmptyState, AdminPageHeader, AdminStatusBadge, AdminTableShell, ShowtimeStatusBadge,
  formatCurrencyVN, formatDateVN, formatNumberVN, formatRoomDisplay,
} from '../kit';
import { AdminShowtimeBatchModal } from './AdminShowtimeBatchModal';
import { AdminOverlapCleanupModal } from './AdminOverlapCleanupModal';

export function AdminShowtimesView({ isAdmin }: { isAdmin: boolean }) {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [cinemaId, setCinemaId] = useState('');
  const [movieId, setMovieId] = useState(() => searchParams.get('movieId') ?? '');
  const [status, setStatus] = useState(''); const [dateFrom, setDateFrom] = useState('');
  const [batchOpen, setBatchOpen] = useState(false); const [overlapOpen, setOverlapOpen] = useState(false);
  const { data: cinemas = [] } = useAdminCinemasList();
  const { data, isLoading } = useAdminShowtimesPaged({ page, cinemaId: cinemaId || undefined, movieId: movieId || undefined, status: status || undefined, dateFrom: dateFrom || undefined });
  const statusMut = useUpdateShowtimeStatusMutation();
  const hasFilters = Boolean(cinemaId || movieId || status || dateFrom);
  const resetFilters = () => { setCinemaId(''); setMovieId(''); setStatus(''); setDateFrom(''); setPage(1); };

  const changeStatus = (row: AdminShowtimeRecord, next: 'OPEN' | 'CLOSED' | 'CANCELLED') => {
    const apply = async (reason?: string) => {
      try {
        await statusMut.mutateAsync({ id: row.id, status: next, reason });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã cập nhật trạng thái suất ${row.showTime}.` });
      } catch (err) {
        useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
      }
    };
    if (next === 'CANCELLED') {
      useFeedbackStore.getState().openDialog({
        tone: 'danger', title: 'Hủy suất chiếu', message: `Hủy suất ${row.movieName} (${formatDateVN(row.showDate)} ${row.showTime})?`,
        confirmLabel: 'Xác nhận hủy', cancelLabel: 'Đóng',
        inputConfig: { label: 'Lý do hủy suất', placeholder: 'VD: Lỗi kỹ thuật máy chiếu', minLength: 5 },
        onConfirm: (val) => apply(val),
      });
      return;
    }
    void apply();
  };

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Quản Lý Lịch Chiếu"
        description="Lịch chiếu toàn hệ thống, tỷ lệ lấp đầy ghế, lập lịch hàng loạt & quét trùng giờ."
        badge={data ? `${formatNumberVN(data.total)} suất` : undefined}
        actions={isAdmin ? (
          <>
            <button type="button" onClick={() => setOverlapOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-500/25">
              <ShieldAlert className="h-3.5 w-3.5" /> Quét lịch chồng giờ
            </button>
            <button type="button" onClick={() => setBatchOpen(true)} className={ADM_BTN_NAVY}>
              <CalendarPlus className="h-3.5 w-3.5" /> Lập lịch hàng loạt
            </button>
          </>
        ) : undefined}
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <select value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setPage(1); }} aria-label="Lọc rạp" className={`${ADM_SELECT_CLS} max-w-[220px]`}>
          <option value="">Tất cả cụm rạp</option>
          {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc trạng thái" className={`${ADM_SELECT_CLS} max-w-[190px]`}>
          <option value="">Mọi trạng thái</option>
          <option value="OPEN">Đang mở bán</option>
          <option value="CLOSED">Đã đóng bán</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>
        <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} aria-label="Từ ngày" className={`${ADM_INPUT_CLS} max-w-[170px]`} />
        {hasFilters && (
          <button type="button" onClick={resetFilters} className={ADM_BTN_OUTLINE}>
            <RotateCcw className="h-3.5 w-3.5" /> Đặt lại lọc
          </button>
        )}
      </div>

      {!isLoading && (!data || data.items.length === 0) ? (
        <AdminEmptyState message="Không có suất chiếu nào khớp bộ lọc." />
      ) : (
        <AdminTableShell>
          <table className="w-full text-left text-xs">
            <thead className={ADM_THEAD_CLS}>
              <tr>
                <th className="px-4 py-3">Phim &amp; Phòng chiếu</th>
                <th className="px-4 py-3">Ngày &amp; Giờ</th>
                <th className="px-4 py-3">Lấp đầy ghế</th>
                {isAdmin && <th className="px-4 py-3">Giá vé</th>}
                <th className="px-4 py-3">Trạng thái</th>
                {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className={ADM_TBODY_CLS}>
              {isLoading && <tr><td colSpan={isAdmin ? 6 : 4} className="adm-muted px-4 py-6 text-center">Đang tải lịch chiếu...</td></tr>}
              {!isLoading && (data?.items ?? []).map((row) => {
                const pct = Math.min(100, Math.round((row.soldSeatsCount / Math.max(1, row.totalSeats)) * 100));
                const roomInfo = formatRoomDisplay(row.cinemaName, row.roomName, row.format);
                return (
                  <tr key={row.id} className="adm-row transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-bold">{row.movieName}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="adm-muted text-[11px]">{roomInfo.primary}</span>
                        {roomInfo.showFormatPill && <AdminStatusBadge label={row.format} tone="blue" dot={false} />}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{formatDateVN(row.showDate)} • {row.showTime}</td>
                    <td className="px-4 py-3">
                      <p className="text-[11px] font-semibold tabular-nums">{formatNumberVN(row.soldSeatsCount)} / {formatNumberVN(row.totalSeats)} ghế ({pct}%)</p>
                      <div className="adm-subtle mt-1 h-1.5 w-24 overflow-hidden rounded-full">
                        <div className="h-full rounded-full bg-[#F58020]" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    {isAdmin && <td className="px-4 py-3 font-bold tabular-nums">{row.basePrice ? formatCurrencyVN(row.basePrice) : '—'}</td>}
                    <td className="px-4 py-3"><ShowtimeStatusBadge status={row.status} /></td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {row.status === 'OPEN' && <button type="button" onClick={() => changeStatus(row, 'CLOSED')} className={`${ADM_BTN_OUTLINE} px-2.5 py-1 text-[11px]`}>Đóng bán</button>}
                          {row.status === 'CLOSED' && <button type="button" onClick={() => changeStatus(row, 'OPEN')} className="rounded-lg border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-600 hover:bg-emerald-500/10">Mở lại</button>}
                          {row.status !== 'CANCELLED' && <button type="button" onClick={() => changeStatus(row, 'CANCELLED')} className="rounded-lg border border-red-500/40 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-500/10">Hủy</button>}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AdminTableShell>
      )}

      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      {isAdmin && <AdminShowtimeBatchModal open={batchOpen} onClose={() => setBatchOpen(false)} />}
      {isAdmin && <AdminOverlapCleanupModal open={overlapOpen} cinemaId={cinemaId} onClose={() => setOverlapOpen(false)} />}
    </div>
  );
}
