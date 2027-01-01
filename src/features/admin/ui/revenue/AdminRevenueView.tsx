import { useState } from 'react';
import { Banknote, Percent, RotateCcw, Wallet } from 'lucide-react';
import { useCinemaGroups } from '@/features/showtime';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminRevenueSummary } from '../../model/useAdminOrdersQueries';
import {
  ADM_INPUT_CLS, ADM_SELECT_CLS, AdminPageHeader, formatCurrencyVN, formatNumberVN,
} from '../kit';
import { AdminRevenueComparisonChart } from './AdminRevenueComparisonChart';

function vnTodayOffset(daysBack: number): string {
  return new Date(Date.now() + 7 * 3600_000 - daysBack * 86_400_000).toISOString().slice(0, 10);
}

type Preset = 'today' | '7d' | '30d' | 'custom';

export function AdminRevenueView() {
  const [preset, setPreset] = useState<Preset>('7d');
  const [dateFrom, setDateFrom] = useState(() => vnTodayOffset(6));
  const [dateTo, setDateTo] = useState(() => vnTodayOffset(0));
  const [cinemaId, setCinemaId] = useState('');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const cinemas = cinemaGroups.flatMap((g) => g.cinemas);

  const applyPreset = (next: Preset) => {
    setPreset(next);
    const today = vnTodayOffset(0);
    if (next === 'today') { setDateFrom(today); setDateTo(today); }
    else if (next === '7d') { setDateFrom(vnTodayOffset(6)); setDateTo(today); }
    else if (next === '30d') { setDateFrom(vnTodayOffset(29)); setDateTo(today); }
  };

  const { data, isLoading, isError, error, refetch } = useAdminRevenueSummary({
    dateFrom, dateTo, cinemaId: cinemaId || undefined,
  });

  const presets: { id: Preset; label: string }[] = [
    { id: 'today', label: 'Hôm nay' }, { id: '7d', label: '7 ngày' },
    { id: '30d', label: '30 ngày' }, { id: 'custom', label: 'Tùy chọn' },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Báo Cáo Doanh Thu Thực Thu"
        description="Đối chiếu doanh thu đơn PAID, thực thu SePay, hoàn vé và tỷ trọng theo rạp/phim."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((p) => (
              <button key={p.id} type="button" onClick={() => applyPreset(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${preset === p.id ? 'bg-[#F58020] text-white' : 'adm-surface border'}`}>
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <input type="date" aria-label="Từ ngày báo cáo" value={dateFrom} onChange={(e) => { setPreset('custom'); setDateFrom(e.target.value); }} className={`${ADM_INPUT_CLS} max-w-[170px]`} />
        <span className="adm-muted text-xs font-bold">→</span>
        <input type="date" aria-label="Đến ngày báo cáo" value={dateTo} onChange={(e) => { setPreset('custom'); setDateTo(e.target.value); }} className={`${ADM_INPUT_CLS} max-w-[170px]`} />
        <select aria-label="Lọc doanh thu theo rạp" value={cinemaId} onChange={(e) => setCinemaId(e.target.value)} className={`${ADM_SELECT_CLS} max-w-[230px]`}>
          <option value="">Toàn bộ cụm rạp</option>
          {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {isLoading ? <QueryLoadingState /> : isError || !data ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Doanh thu đơn PAID', value: formatCurrencyVN(data.grossPaidAmount), sub: `${formatNumberVN(data.paidOrdersCount)} đơn · ${formatNumberVN(data.paidTicketsCount)} vé`, icon: Banknote, box: 'bg-orange-500/15 text-[#F58020]' },
              { label: 'Tiền thực thu SePay', value: formatCurrencyVN(data.actualReceivedAmount), sub: data.overpaidDifference > 0 ? `Chuyển thừa: +${formatCurrencyVN(data.overpaidDifference)}` : 'Khớp giao dịch nhận vào', icon: Wallet, box: 'bg-blue-500/15 text-[#034EA2]' },
              { label: 'Giá trị đã hoàn', value: formatCurrencyVN(data.refundedAmount), sub: `${formatNumberVN(data.refundedOrdersCount)} đơn REFUNDED`, icon: RotateCcw, box: 'bg-purple-500/15 text-purple-500' },
              { label: 'Tổng giảm giá (Voucher + Stars)', value: formatCurrencyVN(data.totalVoucherDiscount + data.totalStarsDiscount), sub: `Voucher: ${formatCurrencyVN(data.totalVoucherDiscount)} · Stars: ${formatCurrencyVN(data.totalStarsDiscount)}`, icon: Percent, box: 'bg-emerald-500/15 text-emerald-500' },
            ].map(({ label, value, sub, icon: Icon, box }) => (
              <div key={label} className="adm-surface rounded-xl border p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="adm-muted text-xs font-semibold">{label}</span>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${box}`}><Icon className="h-4 w-4" /></span>
                </div>
                <p className="mt-2.5 text-xl font-extrabold tabular-nums">{value}</p>
                <p className="adm-muted mt-1 text-[11px] font-medium tabular-nums">{sub}</p>
              </div>
            ))}
          </div>

          <AdminRevenueComparisonChart series={data.dailySeries} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="adm-surface rounded-xl border p-4">
              <h2 className="mb-3 text-sm font-extrabold uppercase">Doanh thu theo Cụm Rạp</h2>
              {data.byCinema.length === 0 ? <p className="adm-muted text-xs">Chưa có doanh thu trong khoảng ngày này.</p> : (
                <div className="space-y-3 text-xs">
                  {data.byCinema.map((c) => (
                    <div key={c.cinemaId} className="space-y-1">
                      <div className="flex justify-between font-semibold tabular-nums"><span>{c.cinemaName}</span><span className="text-[#F58020]">{formatCurrencyVN(c.revenue)} ({c.sharePercent}%)</span></div>
                      <div className="adm-subtle h-1.5 w-full rounded-full"><div className="h-full rounded-full bg-[#034EA2]" style={{ width: `${Math.min(100, c.sharePercent)}%` }} /></div>
                      <p className="adm-muted text-[11px] tabular-nums">{formatNumberVN(c.ordersCount)} đơn · {formatNumberVN(c.ticketsCount)} vé</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="adm-surface rounded-xl border p-4">
              <h2 className="mb-3 text-sm font-extrabold uppercase">Doanh thu theo Phim</h2>
              {data.byMovie.length === 0 ? <p className="adm-muted text-xs">Chưa có doanh thu trong khoảng ngày này.</p> : (
                <div className="space-y-3 text-xs">
                  {data.byMovie.map((m) => (
                    <div key={m.movieId} className="space-y-1">
                      <div className="flex justify-between font-semibold tabular-nums"><span>{m.movieName}</span><span className="text-[#F58020]">{formatCurrencyVN(m.revenue)} ({m.sharePercent}%)</span></div>
                      <div className="adm-subtle h-1.5 w-full rounded-full"><div className="h-full rounded-full bg-[#F58020]" style={{ width: `${Math.min(100, m.sharePercent)}%` }} /></div>
                      <p className="adm-muted text-[11px] tabular-nums">{formatNumberVN(m.ordersCount)} đơn · {formatNumberVN(m.ticketsCount)} vé</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
