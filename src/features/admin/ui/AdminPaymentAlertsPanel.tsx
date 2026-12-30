import { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCurrentUser } from '@/features/auth';
import { formatCurrency } from '@/shared/lib/format';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminPaymentAlerts, useResolveAdminPaymentAlertMutation } from '../model/useAdminQueries';

const STATUS_LABEL: Record<string, string> = {
  LATE_PAYMENT_NEEDS_REFUND: 'Chuyển trễ',
  UNDERPAID: 'Thiếu tiền',
  OVERPAID_MATCHED: 'Dư tiền',
  UNMATCHED: 'Chưa khớp',
};

export function AdminPaymentAlertsPanel() {
  const { data: user } = useCurrentUser();
  const { data: alerts = [], isLoading, isError, refetch } = useAdminPaymentAlerts(true);
  const resolveMutation = useResolveAdminPaymentAlertMutation();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const isAdmin = user?.role === 'ADMIN';

  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState message="Không thể tải hàng đợi đối soát SePay." onRetry={() => refetch()} />;
  if (alerts.length === 0) {
    return <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">Không có giao dịch SePay cần đối soát.</div>;
  }

  return (
    <section className="space-y-4 rounded-lg border border-red-200 bg-red-50 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-red-700">
          <AlertTriangle className="h-5 w-5" /> Đối soát SePay ({alerts.length})
        </h3>
        <button type="button" onClick={() => refetch()} className="rounded p-1 text-red-600 hover:bg-red-100" aria-label="Tải lại">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert.id} className="rounded border border-red-200 bg-white p-4 text-xs text-neutral-700">
            <div className="flex flex-wrap justify-between gap-2">
              <strong>{STATUS_LABEL[alert.status] || alert.status}</strong>
              <span>Đơn: {alert.bookingCode || 'Chưa khớp'}</span>
              <span>Chênh lệch: {formatCurrency(alert.discrepancyAmount)}</span>
            </div>
            <p className="mt-1">Nhận {formatCurrency(alert.amount)} · Dự kiến {alert.expectedAmount === null ? '—' : formatCurrency(alert.expectedAmount)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={notes[alert.id] || ''}
                onChange={(event) => setNotes((current) => ({ ...current, [alert.id]: event.target.value }))}
                placeholder="Ghi chú xử lý"
                disabled={!isAdmin || resolveMutation.isPending}
                className="min-w-52 flex-1 rounded border border-neutral-300 px-2 py-1.5"
              />
              <button
                type="button"
                disabled={!isAdmin || !notes[alert.id]?.trim() || resolveMutation.isPending}
                onClick={() => resolveMutation.mutate({ id: alert.id, note: notes[alert.id].trim(), markRefunded: false })}
                className="rounded bg-[#034ea2] px-3 py-1.5 font-bold text-white disabled:opacity-40"
              >
                Xác nhận đã xử lý
              </button>
              <button
                type="button"
                disabled={!isAdmin || !notes[alert.id]?.trim() || resolveMutation.isPending}
                onClick={() => resolveMutation.mutate({ id: alert.id, note: notes[alert.id].trim(), markRefunded: true })}
                className="rounded bg-red-600 px-3 py-1.5 font-bold text-white disabled:opacity-40"
              >
                Hoàn tiền
              </button>
            </div>
            {!isAdmin && <p className="mt-2 text-red-600">STAFF chỉ được xem, ADMIN mới được xác nhận xử lý.</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
