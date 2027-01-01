import { Wrench } from 'lucide-react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminShowtimeSeatMap } from '../../model/useAdminSeatMapQueries';
import { ADM_BTN_OUTLINE, AdminModalFrame, formatDateVN, formatNumberVN } from '../kit';

interface Props { showtimeId: string | null; onClose: () => void; }

export function AdminShowtimeSeatDrawer({ showtimeId, onClose }: Props) {
  const { data, isLoading, isError, error, refetch } = useAdminShowtimeSeatMap(showtimeId);

  const paidSet = new Set(data?.paidSeats ?? []);
  const pendingSet = new Set(data?.pendingSeats ?? []);
  const heldSet = new Set(data?.heldSeats ?? []);
  const disabledSet = new Set(data?.disabledSeats ?? []);
  const totalSeats = data ? data.rows.length * data.cols.length : 0;

  return (
    <AdminModalFrame
      open={Boolean(showtimeId)}
      onClose={onClose}
      size="lg"
      title={data ? `Soi ghế: ${data.movieName}` : 'Sơ đồ ghế suất chiếu'}
      subtitle={data ? `${data.cinemaName} · ${data.roomName} (${data.format}) · ${formatDateVN(data.showDate)} ${data.showTime}` : 'Đang tải trạng thái ghế thời gian thực...'}
      footer={<button type="button" onClick={onClose} className={ADM_BTN_OUTLINE}>Đóng</button>}
    >
      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data ? null : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="adm-subtle rounded-lg border p-2.5 text-center">
              <p className="adm-muted text-[10px] font-bold uppercase">Đã bán (PAID)</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-emerald-600">{formatNumberVN(paidSet.size)}</p>
            </div>
            <div className="adm-subtle rounded-lg border p-2.5 text-center">
              <p className="adm-muted text-[10px] font-bold uppercase">Chờ thanh toán</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-amber-600">{formatNumberVN(pendingSet.size + heldSet.size)}</p>
            </div>
            <div className="adm-subtle rounded-lg border p-2.5 text-center">
              <p className="adm-muted text-[10px] font-bold uppercase">Bảo trì</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-red-600">{formatNumberVN(disabledSet.size)}</p>
            </div>
            <div className="adm-subtle rounded-lg border p-2.5 text-center">
              <p className="adm-muted text-[10px] font-bold uppercase">Còn trống</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#034EA2]">
                {formatNumberVN(Math.max(0, totalSeats - paidSet.size - pendingSet.size - heldSet.size - disabledSet.size))}
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-sm">
            <div className="h-1.5 w-full rounded-full bg-[#F58020]/70" />
            <p className="adm-muted mt-1 text-center text-[10px] font-bold uppercase tracking-widest">Màn hình</p>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[460px] space-y-1.5">
              {data.rows.map((row) => (
                <div key={row} className="flex items-center justify-center gap-1.5">
                  <span className="adm-muted w-5 text-center text-[11px] font-bold">{row}</span>
                  <div className="flex items-center gap-1">
                    {data.cols.map((col) => {
                      const code = `${row}${col}`;
                      const isDisabled = disabledSet.has(code);
                      const isPaid = paidSet.has(code);
                      const isHold = pendingSet.has(code) || heldSet.has(code);
                      const cls = isPaid
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : isHold
                          ? 'border-amber-400 bg-amber-400/25 text-amber-700'
                          : isDisabled
                            ? 'border-red-500/60 bg-red-500/20 text-red-600'
                            : 'adm-surface border';
                      return (
                        <div key={code} title={`${code}: ${isPaid ? 'Đã bán' : isHold ? 'Đang giữ' : isDisabled ? 'Bảo trì' : 'Trống'}`} className={`flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold ${cls}`}>
                          {isDisabled && !isPaid ? <Wrench className="h-3 w-3" /> : col}
                        </div>
                      );
                    })}
                  </div>
                  <span className="adm-muted w-5 text-center text-[11px] font-bold">{row}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="adm-border flex flex-wrap items-center justify-center gap-4 border-t pt-3 text-[11px] font-semibold">
            <span className="text-emerald-600">■ Đã bán (PAID)</span>
            <span className="text-amber-600">■ Đang giữ (PENDING/HOLD)</span>
            <span className="text-red-600">■ Bảo trì</span>
            <span>□ Ghế trống</span>
          </div>
        </div>
      )}
    </AdminModalFrame>
  );
}
