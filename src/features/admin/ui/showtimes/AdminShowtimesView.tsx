import { useState } from 'react';
import { CalendarPlus, ShieldAlert } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/format';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminShowtimeRecord } from '../../api/adminCatalogApi';
import { useAdminCinemasList, useAdminShowtimesPaged, useUpdateShowtimeStatusMutation } from '../../model/useAdminCatalogQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import { AdminShowtimeBatchModal } from './AdminShowtimeBatchModal';
import { AdminOverlapCleanupModal } from './AdminOverlapCleanupModal';

export function AdminShowtimesView({ isAdmin }: { isAdmin: boolean }) {
  const [page, setPage] = useState(1);
  const [cinemaId, setCinemaId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [batchOpen, setBatchOpen] = useState(false);
  const [overlapOpen, setOverlapOpen] = useState(false);

  const { data: cinemas = [] } = useAdminCinemasList();
  const { data, isLoading } = useAdminShowtimesPaged({ page, cinemaId: cinemaId || undefined, status: status || undefined, dateFrom: dateFrom || undefined });
  const statusMut = useUpdateShowtimeStatusMutation();

  const changeStatus = (row: AdminShowtimeRecord, next: 'OPEN' | 'CLOSED' | 'CANCELLED') => {
    const apply = async (reason?: string) => {
      try {
        await statusMut.mutateAsync({ id: row.id, status: next, reason });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã chuyển suất ${row.showTime} sang ${next}.` });
      } catch (err) {
        useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
      }
    };
    if (next === 'CANCELLED') {
      useFeedbackStore.getState().openDialog({
        tone: 'danger', title: 'Hủy suất chiếu', message: `Hủy suất ${row.movieName} (${row.showDate} ${row.showTime})?`,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setPage(1); }} aria-label="Lọc rạp" className="rounded border px-2.5 py-2">
            <option value="">Tất cả rạp</option>
            {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc trạng thái" className="rounded border px-2.5 py-2">
            <option value="">Mọi trạng thái</option>
            <option value="OPEN">Đang mở bán (OPEN)</option>
            <option value="CLOSED">Ngừng bán (CLOSED)</option>
            <option value="CANCELLED">Đã hủy (CANCELLED)</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} aria-label="Từ ngày" className="rounded border px-2.5 py-1.5" />
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOverlapOpen(true)} className="inline-flex items-center gap-1 rounded border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
              <ShieldAlert className="h-3.5 w-3.5" /> Quét lịch chồng giờ
            </button>
            <button type="button" onClick={() => setBatchOpen(true)} className="inline-flex items-center gap-1 rounded bg-[#034EA2] px-3 py-2 text-xs font-bold text-white">
              <CalendarPlus className="h-3.5 w-3.5" /> Lập lịch hàng loạt
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-neutral-50 text-[11px] uppercase text-neutral-500">
            <tr>
              <th className="px-3 py-2.5">Phim / Phòng</th>
              <th className="px-3 py-2.5">Ngày & Giờ</th>
              <th className="px-3 py-2.5">Lấp đầy ghế</th>
              {isAdmin && <th className="px-3 py-2.5">Giá vé</th>}
              <th className="px-3 py-2.5">Trạng thái</th>
              {isAdmin && <th className="px-3 py-2.5 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={isAdmin ? 6 : 4} className="px-3 py-6 text-center text-neutral-400">Đang tải...</td></tr>}
            {!isLoading && (data?.items ?? []).map((row) => {
              const pct = Math.min(100, Math.round((row.soldSeatsCount / Math.max(1, row.totalSeats)) * 100));
              return (
                <tr key={row.id} className="hover:bg-neutral-50">
                  <td className="px-3 py-2.5">
                    <p className="font-bold text-[#333333]">{row.movieName}</p>
                    <p className="text-[11px] text-neutral-500">{row.cinemaName} • {row.roomName} ({row.format})</p>
                  </td>
                  <td className="px-3 py-2.5 font-semibold">{row.showDate} • {row.showTime}</td>
                  <td className="px-3 py-2.5">
                    <p className="text-[11px] font-semibold">{row.soldSeatsCount}/{row.totalSeats} ghế ({pct}%)</p>
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded bg-neutral-200">
                      <div className="h-full bg-[#F58020]" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  {isAdmin && <td className="px-3 py-2.5 font-semibold">{row.basePrice ? formatCurrency(row.basePrice) : '—'}</td>}
                  <td className="px-3 py-2.5"><span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-bold">{row.status}</span></td>
                  {isAdmin && (
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        {row.status === 'OPEN' && <button type="button" onClick={() => changeStatus(row, 'CLOSED')} className="rounded border px-2 py-1 text-[11px] font-bold">Đóng bán</button>}
                        {row.status === 'CLOSED' && <button type="button" onClick={() => changeStatus(row, 'OPEN')} className="rounded border border-emerald-300 px-2 py-1 text-[11px] font-bold text-emerald-700">Mở lại</button>}
                        {row.status !== 'CANCELLED' && <button type="button" onClick={() => changeStatus(row, 'CANCELLED')} className="rounded border border-red-300 px-2 py-1 text-[11px] font-bold text-red-600">Hủy</button>}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      {isAdmin && <AdminShowtimeBatchModal open={batchOpen} onClose={() => setBatchOpen(false)} />}
      {isAdmin && <AdminOverlapCleanupModal open={overlapOpen} cinemaId={cinemaId} onClose={() => setOverlapOpen(false)} />}
    </div>
  );
}
