import { useFeedbackStore } from '@/shared/feedback';
import type { AdminPaymentAlert } from '@/features/admin/api/adminApi';
import { useResolveAdminPaymentAlertMutation } from '@/features/admin/model/useAdminQueries';

export function useAlertResolution() {
  const mutation = useResolveAdminPaymentAlertMutation();
  const requestResolution = (alert: AdminPaymentAlert, markRefunded: boolean) => {
    if (mutation.isPending || alert.status === 'RECEIVED' || (markRefunded && !alert.canRefundTicket)) return;
    const { openDialog, pushToast } = useFeedbackStore.getState();
    openDialog({
      dedupeKey: `ADMIN_RESOLVE_${alert.id}`,
      priority: 1,
      tone: markRefunded ? 'danger' : 'warning',
      title: markRefunded ? 'Xác nhận hoàn tiền và hủy vé?' : 'Đóng cảnh báo thanh toán?',
      message: markRefunded
        ? `Chỉ xác nhận sau khi đã hoàn tiền cho đơn ${alert.bookingCode}. Hệ thống sẽ hủy vé, nhả ghế và thu hồi toàn bộ điểm Stars đã cộng cho đơn này.`
        : 'Ghi nhận kết quả đối soát hoặc hoàn tiền dư, trễ. Thao tác này không hủy vé hoặc thu hồi Stars.',
      confirmLabel: markRefunded ? 'Xác nhận hoàn tiền' : 'Xác nhận đã xử lý',
      cancelLabel: 'Quay lại',
      inputConfig: {
        label: markRefunded ? 'Lý do hoàn tiền' : 'Ghi chú xử lý',
        placeholder: 'Nhập ít nhất 3 ký tự',
        minLength: 3,
      },
      onConfirm: async (reason) => {
        const { refunded } = await mutation.mutateAsync({ id: alert.id, note: (reason ?? '').trim(), markRefunded });
        pushToast({
          tone: 'success',
          message: refunded
            ? `Đã ghi nhận hoàn tiền và hủy vé cho đơn ${alert.bookingCode}.`
            : 'Đã đóng cảnh báo. Vé và điểm Stars được giữ nguyên.',
        });
      },
    });
  };
  return { requestResolution, isPending: mutation.isPending };
}
