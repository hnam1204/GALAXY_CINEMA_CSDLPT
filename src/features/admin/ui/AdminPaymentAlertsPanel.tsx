import { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCurrentUser } from '@/features/auth';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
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

  const handleResolveNoRefund = async (alertId: string) => {
    const note = (notes[alertId] || '').trim();
    if (!note) return;
    try {
      await resolveMutation.mutateAsync({ id: alertId, note, markRefunded: false });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã đánh dấu xử lý giao dịch đối soát.' });
    } catch (error) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(error).message });
    }
  };

  const requestRefundModal = (alert: (typeof alerts)[number]) => {
    useFeedbackStore.getState().openDialog({
      dedupeKey: `ADMIN_REFUND_${alert.id}`,
      priority: 1,
      tone: 'danger',
      title: 'Xác nhận hoàn tiền & thu hồi Stars?',
      message: `Đơn ${alert.bookingCode || 'Chưa khớp'} (đã nhận ${formatCurrency(alert.amount)}). Thao tác này sẽ đánh dấu hoàn tiền, hủy ghế đã bán (nếu có) và thu hồi toàn bộ điểm Stars đã cộng cho đơn này.`,
      confirmLabel: 'Xác nhận hoàn tiền',
      cancelLabel: 'Quay lại',
      inputConfig: {
        label: 'Lý do hoàn tiền (tối thiểu 3 ký tự)',
        placeholder: 'VD: Đã hoàn tiền qua TPBank cho khách',
        minLength: 3,
        initialValue: notes[alert.id] || '',
      },
      onConfirm: async (reason) => {
        await resolveMutation.mutateAsync({ id: alert.id, note: (reason || '').trim(), markRefunded: true });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã xác nhận hoàn tiền cho đơn ${alert.bookingCode || alert.id}.` });
      },
    });
  };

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
                onClick={() => void handleResolveNoRefund(alert.id)}
                className="rounded bg-[#034ea2] px-3 py-1.5 font-bold text-white disabled:opacity-40"
              >
                Xác nhận đã xử lý
              </button>
              <button
                type="button"
                disabled={!isAdmin || resolveMutation.isPending}
                onClick={() => requestRefundModal(alert)}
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
