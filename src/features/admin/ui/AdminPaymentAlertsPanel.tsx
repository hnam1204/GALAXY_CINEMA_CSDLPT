import { AlertTriangle, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDateTimeVn } from '@/shared/lib/format';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminPaymentAlerts } from '@/features/admin/model/useAdminQueries';
import { useAlertResolution } from '@/features/admin/model/useAlertResolution';

const STATUS_LABEL: Record<string, string> = {
  LATE_PAYMENT_NEEDS_REFUND: 'Cần hoàn tiền giao dịch trễ hoặc trùng',
  UNDERPAID: 'Thiếu tiền',
  OVERPAID_MATCHED: 'Dư tiền',
  UNMATCHED: 'Chưa khớp',
  RECEIVED: 'Chờ xử lý quá 2 phút',
};

export function AdminPaymentAlertsPanel({ isAdmin }: { isAdmin: boolean }) {
  const { data: alerts = [], isLoading, isError, refetch } = useAdminPaymentAlerts();
  const { requestResolution, isPending } = useAlertResolution();

  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState message="Không thể tải hàng đợi đối soát SePay." onRetry={() => refetch()} />;

  return (
    <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#333333]">
          <AlertTriangle className="h-5 w-5 text-[#f58020]" /> Đối soát SePay ({alerts.length})
        </h3>
        <button type="button" onClick={() => refetch()} className="rounded p-1 text-[#034ea2] hover:bg-blue-50" aria-label="Tải lại">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      {!alerts.length && <p className="text-sm text-emerald-700">Không có giao dịch SePay cần đối soát.</p>}
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert.id} className="rounded border border-red-200 bg-white p-4 text-xs text-neutral-700">
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="text-red-700">{STATUS_LABEL[alert.status] || 'Cần kiểm tra'}</strong>
              <span>Đơn: {alert.bookingCode || 'Chưa khớp'}</span>
              <span>{formatDateTimeVn(alert.createdAt)}</span>
            </div>
            {isAdmin && alert.amount != null && (
              <p className="mt-1">Nhận {formatCurrency(alert.amount)}
                {alert.expectedAmount != null && ` · Dự kiến ${formatCurrency(alert.expectedAmount)}`}
                {alert.discrepancyAmount != null && ` · Chênh lệch ${formatCurrency(alert.discrepancyAmount)}`}
              </p>
            )}
            {isAdmin && alert.status === 'RECEIVED' && <p className="mt-2">Chờ xử lý lại. Số lần nhận giao dịch: {alert.attemptCount}</p>}
            {isAdmin && alert.status !== 'RECEIVED' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => requestResolution(alert, false)}
                  className="rounded bg-[#034ea2] px-3 py-1.5 font-bold text-white disabled:opacity-40"
                >
                  Đóng cảnh báo
                </button>
                {alert.canRefundTicket && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => requestResolution(alert, true)}
                    className="rounded bg-red-600 px-3 py-1.5 font-bold text-white disabled:opacity-40"
                  >
                    Hoàn tiền và hủy vé
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
