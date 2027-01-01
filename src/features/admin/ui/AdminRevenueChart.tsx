import { Link } from 'react-router-dom';
import { formatCurrency } from '@/shared/lib/format';
import type { AdminRevenueSplit7d, DailyRevenuePoint } from '../api/adminApiTypes';

interface AdminRevenueChartProps {
  points: DailyRevenuePoint[];
  split?: AdminRevenueSplit7d;
  isDark?: boolean;
}

export function AdminRevenueChart({ points, split, isDark = false }: AdminRevenueChartProps) {
  const maxRevenue = Math.max(...points.map((p) => p.paidRevenue), 1);
  const chartHeight = 140;
  const cardCls = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const labelFill = isDark ? '#CBD5E1' : '#4A4A4A';
  const dateFill = isDark ? '#94A3B8' : '#666666';
  const emptyBar = isDark ? '#1E293B' : '#E5E7EB';
  const comboPct = split ? Math.min(100, Math.max(0, split.comboSharePercent)) : 0;

  return (
    <div className={`rounded-lg border p-4 shadow-xs ${cardCls}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold uppercase">Doanh thu 7 ngày gần nhất (UTC+7)</h2>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className={muted}>
            Tổng 7 ngày: <strong className="text-[#F58020]">{formatCurrency(points.reduce((s, p) => s + p.paidRevenue, 0))}</strong>
          </span>
          <Link to="/admin/revenue" className="font-bold text-[#034EA2] hover:underline">Báo cáo →</Link>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${points.length * 80} ${chartHeight + 36}`}
        className="h-44 w-full"
        role="img"
        aria-label="Biểu đồ doanh thu 7 ngày gần nhất"
      >
        {points.map((pt, idx) => {
          const barH = Math.max(4, Math.round((pt.paidRevenue / maxRevenue) * (chartHeight - 16)));
          const x = idx * 80 + 18;
          const y = chartHeight - barH;
          const shortDate = `${pt.date.slice(8, 10)}/${pt.date.slice(5, 7)}`;
          return (
            <g key={pt.date}>
              <rect x={x} y={y} width={44} height={barH} rx={4} fill={pt.paidRevenue > 0 ? '#F58020' : emptyBar}>
                <title>{`${shortDate}: ${formatCurrency(pt.paidRevenue)} (${pt.paidCount} đơn PAID, ${pt.refundedCount} hoàn)`}</title>
              </rect>
              <text x={x + 22} y={Math.max(12, y - 4)} textAnchor="middle" fontSize="9" fontWeight="700" fill={labelFill}>
                {pt.paidRevenue > 0 ? `${Math.round(pt.paidRevenue / 1000)}k` : '0'}
              </text>
              <text x={x + 22} y={chartHeight + 16} textAnchor="middle" fontSize="10" fontWeight="600" fill={dateFill}>
                {shortDate}
              </text>
              <text x={x + 22} y={chartHeight + 29} textAnchor="middle" fontSize="9" fill="#034EA2">
                {pt.paidCount} vé
              </text>
            </g>
          );
        })}
      </svg>

      {split && (
        <div className={`mt-3 border-t pt-3 text-xs ${isDark ? 'border-slate-800' : 'border-neutral-100'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
            <span>Vé xem phim: <strong className="text-[#034EA2]">{formatCurrency(split.ticketRevenue)}</strong></span>
            <span>Combo F&amp;B: <strong className="text-[#F58020]">{formatCurrency(split.comboRevenue)} ({comboPct}%)</strong></span>
          </div>
          <div className={`mt-1.5 flex h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-neutral-100'}`}>
            <div className="h-full bg-[#034EA2]" style={{ width: `${100 - comboPct}%` }} />
            <div className="h-full bg-[#F58020]" style={{ width: `${comboPct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
