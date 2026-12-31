import { formatCurrency } from '@/shared/lib/format';

interface DailyPoint {
  date: string;
  grossPaidAmount: number;
  actualReceivedAmount: number;
  paidOrdersCount: number;
  refundedOrdersCount: number;
}

export function AdminRevenueComparisonChart({ series }: { series: DailyPoint[] }) {
  const maxVal = Math.max(...series.map((p) => Math.max(p.grossPaidAmount, p.actualReceivedAmount)), 1);
  const slotWidth = series.length > 14 ? 40 : 68;
  const chartHeight = 150;

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 text-[#333333] shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold uppercase">So sánh Doanh thu PAID vs Thực thu SePay (UTC+7)</h2>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#F58020]" /> Doanh thu PAID</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-[#034EA2]" /> Thực thu SePay</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${Math.max(series.length * slotWidth, 280)} ${chartHeight + 30}`}
          className="h-48 w-full min-w-[420px]"
          role="img"
          aria-label="Biểu đồ so sánh doanh thu PAID và thực thu SePay theo ngày"
        >
          {series.map((pt, idx) => {
            const paidH = Math.max(3, Math.round((pt.grossPaidAmount / maxVal) * (chartHeight - 16)));
            const recvH = Math.max(3, Math.round((pt.actualReceivedAmount / maxVal) * (chartHeight - 16)));
            const x = idx * slotWidth + 8;
            const barW = Math.max(8, Math.floor((slotWidth - 20) / 2));
            const label = `${pt.date.slice(8, 10)}/${pt.date.slice(5, 7)}`;
            return (
              <g key={pt.date}>
                <rect x={x} y={chartHeight - paidH} width={barW} height={paidH} rx={3} fill={pt.grossPaidAmount > 0 ? '#F58020' : '#E5E7EB'}>
                  <title>{`${label} — PAID: ${formatCurrency(pt.grossPaidAmount)} (${pt.paidOrdersCount} đơn)`}</title>
                </rect>
                <rect x={x + barW + 3} y={chartHeight - recvH} width={barW} height={recvH} rx={3} fill={pt.actualReceivedAmount > 0 ? '#034EA2' : '#CBD5E1'}>
                  <title>{`${label} — Thực thu SePay: ${formatCurrency(pt.actualReceivedAmount)}`}</title>
                </rect>
                <text x={x + barW + 1} y={chartHeight + 16} textAnchor="middle" fontSize="9" fontWeight="600" fill="#666666">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
