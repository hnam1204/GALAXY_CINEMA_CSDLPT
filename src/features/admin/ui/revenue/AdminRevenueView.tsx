import { useState } from 'react';
import { Banknote, Percent, RotateCcw, Wallet } from 'lucide-react';
import { useCinemaGroups } from '@/features/showtime';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { formatCurrency } from '@/shared/lib/format';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useAdminRevenueSummary } from '../../model/useAdminOrdersQueries';
import { AdminRevenueComparisonChart } from './AdminRevenueComparisonChart';

function vnTodayOffset(daysBack: number): string {
  const vnMs = Date.now() + 7 * 3600_000 - daysBack * 86_400_000;
  return new Date(vnMs).toISOString().slice(0, 10);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="BÁO CÁO DOANH THU THỰC THU" as="h1" />
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button key={p.id} type="button" onClick={() => applyPreset(p.id)}
              className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${preset === p.id ? 'bg-[#F58020] text-white' : 'border border-neutral-300 bg-white text-[#333333] hover:bg-neutral-50'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Từ ngày báo cáo" value={dateFrom} onChange={(e) => { setPreset('custom'); setDateFrom(e.target.value); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
        <span className="text-xs text-neutral-500">→</span>
        <input type="date" aria-label="Đến ngày báo cáo" value={dateTo} onChange={(e) => { setPreset('custom'); setDateTo(e.target.value); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
        <select aria-label="Lọc doanh thu theo rạp" value={cinemaId} onChange={(e) => setCinemaId(e.target.value)} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]">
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
              { label: 'Doanh thu đơn PAID', value: formatCurrency(data.grossPaidAmount), sub: `${data.paidOrdersCount} đơn · ${data.paidTicketsCount} vé`, icon: Banknote },
              { label: 'Tiền thực thu SePay', value: formatCurrency(data.actualReceivedAmount), sub: data.overpaidDifference > 0 ? `Chuyển thừa: +${formatCurrency(data.overpaidDifference)}` : 'Khớp giao dịch nhận vào', icon: Wallet },
              { label: 'Giá trị đã hoàn', value: formatCurrency(data.refundedAmount), sub: `${data.refundedOrdersCount} đơn REFUNDED`, icon: RotateCcw },
              { label: 'Tổng giảm giá (Voucher + Stars)', value: formatCurrency(data.totalVoucherDiscount + data.totalStarsDiscount), sub: `Voucher: ${formatCurrency(data.totalVoucherDiscount)} · Stars: ${formatCurrency(data.totalStarsDiscount)}`, icon: Percent },
            ].map(({ label, value, sub, icon: Icon }) => (
              <div key={label} className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333] shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-500"><span>{label}</span><Icon className="h-4 w-4 text-[#F58020]" /></div>
                <p className="mt-2 text-xl font-extrabold">{value}</p>
                <p className="mt-1 text-[11px] font-semibold text-neutral-500">{sub}</p>
              </div>
            ))}
          </div>

          <AdminRevenueComparisonChart series={data.dailySeries} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333]">
              <h2 className="mb-3 text-sm font-extrabold uppercase">Doanh thu theo Cụm Rạp</h2>
              {data.byCinema.length === 0 ? <p className="text-xs text-neutral-500">Chưa có doanh thu trong khoảng ngày này.</p> : (
                <div className="space-y-2.5 text-xs">
                  {data.byCinema.map((c) => (
                    <div key={c.cinemaId} className="space-y-1">
                      <div className="flex justify-between font-semibold"><span>{c.cinemaName}</span><span className="text-[#F58020]">{formatCurrency(c.revenue)} ({c.sharePercent}%)</span></div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100"><div className="h-full rounded-full bg-[#034EA2]" style={{ width: `${Math.min(100, c.sharePercent)}%` }} /></div>
                      <p className="text-[11px] text-neutral-500">{c.ordersCount} đơn · {c.ticketsCount} vé</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333]">
              <h2 className="mb-3 text-sm font-extrabold uppercase">Doanh thu theo Phim</h2>
              {data.byMovie.length === 0 ? <p className="text-xs text-neutral-500">Chưa có doanh thu trong khoảng ngày này.</p> : (
                <div className="space-y-2.5 text-xs">
                  {data.byMovie.map((m) => (
                    <div key={m.movieId} className="space-y-1">
                      <div className="flex justify-between font-semibold"><span>{m.movieName}</span><span className="text-[#F58020]">{formatCurrency(m.revenue)} ({m.sharePercent}%)</span></div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100"><div className="h-full rounded-full bg-[#F58020]" style={{ width: `${Math.min(100, m.sharePercent)}%` }} /></div>
                      <p className="text-[11px] text-neutral-500">{m.ordersCount} đơn · {m.ticketsCount} vé</p>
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
