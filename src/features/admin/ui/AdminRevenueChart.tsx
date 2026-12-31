import { formatCurrency } from '@/shared/lib/format';
import type { DailyRevenuePoint } from '../api/adminApiTypes';

interface AdminRevenueChartProps {
  points: DailyRevenuePoint[];
}

export function AdminRevenueChart({ points }: AdminRevenueChartProps) {
  const maxRevenue = Math.max(...points.map((p) => p.paidRevenue), 1);
  const chartHeight = 140;

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333] shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold uppercase text-[#333333]">Doanh thu 7 ngày gần nhất (UTC+7)</h2>
        <span className="text-[11px] font-semibold text-neutral-500">
          Tổng 7 ngày: <strong className="text-[#F58020]">{formatCurrency(points.reduce((s, p) => s + p.paidRevenue, 0))}</strong>
        </span>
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
              <rect
                x={x}
                y={y}
                width={44}
                height={barH}
                rx={4}
                fill={pt.paidRevenue > 0 ? '#F58020' : '#E5E7EB'}
              >
                <title>{`${shortDate}: ${formatCurrency(pt.paidRevenue)} (${pt.paidCount} đơn PAID, ${pt.refundedCount} hoàn)`}</title>
              </rect>
              <text x={x + 22} y={Math.max(12, y - 4)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#4A4A4A">
                {pt.paidRevenue > 0 ? `${Math.round(pt.paidRevenue / 1000)}k` : '0'}
              </text>
              <text x={x + 22} y={chartHeight + 16} textAnchor="middle" fontSize="10" fontWeight="600" fill="#666666">
                {shortDate}
              </text>
              <text x={x + 22} y={chartHeight + 29} textAnchor="middle" fontSize="9" fill="#034EA2">
                {pt.paidCount} vé
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
