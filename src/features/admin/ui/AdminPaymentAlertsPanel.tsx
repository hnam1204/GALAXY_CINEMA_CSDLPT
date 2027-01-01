import { AlertTriangle, RefreshCw } from 'lucide-react';
import { formatDateTimeVn } from '@/shared/lib/format';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminPaymentAlerts } from '@/features/admin/model/useAdminQueries';
import { useAlertResolution } from '@/features/admin/model/useAlertResolution';
import { ADM_BTN_DANGER, ADM_BTN_NAVY, AdminStatusBadge, formatCurrencyVN, formatNumberVN } from './kit';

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
    <section className="adm-surface space-y-4 rounded-xl border p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase">
          <AlertTriangle className="h-4 w-4 text-[#F58020]" /> Đối soát SePay ({formatNumberVN(alerts.length)})
        </h3>
        <button type="button" onClick={() => refetch()} className="adm-row rounded-lg p-1.5 text-[#034EA2]" aria-label="Tải lại">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      {!alerts.length && (
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
          <AdminStatusBadge label="Ổn định" tone="emerald" />
          <span>Không có giao dịch SePay cần đối soát.</span>
        </div>
      )}
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert.id} className="adm-subtle rounded-xl border border-red-500/30 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AdminStatusBadge label={STATUS_LABEL[alert.status] || 'Cần kiểm tra'} tone="red" />
              <span className="font-mono font-bold">Đơn: {alert.bookingCode || 'Chưa khớp'}</span>
              <span className="adm-muted tabular-nums">{formatDateTimeVn(alert.createdAt)}</span>
            </div>
            {isAdmin && alert.amount != null && (
              <p className="mt-2 font-semibold tabular-nums">
                Nhận {formatCurrencyVN(alert.amount)}
                {alert.expectedAmount != null && ` · Dự kiến ${formatCurrencyVN(alert.expectedAmount)}`}
                {alert.discrepancyAmount != null && ` · Chênh lệch ${formatCurrencyVN(alert.discrepancyAmount)}`}
              </p>
            )}
            {isAdmin && alert.status === 'RECEIVED' && <p className="adm-muted mt-1.5">Chờ xử lý lại. Số lần nhận giao dịch: {alert.attemptCount}</p>}
            {isAdmin && alert.status !== 'RECEIVED' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={isPending} onClick={() => requestResolution(alert, false)} className={ADM_BTN_NAVY}>
                  Đóng cảnh báo
                </button>
                {alert.canRefundTicket && (
                  <button type="button" disabled={isPending} onClick={() => requestResolution(alert, true)} className={ADM_BTN_DANGER}>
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
