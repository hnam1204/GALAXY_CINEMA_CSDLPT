import { useFeedbackStore } from '@/shared/feedback';
import type { ActivePendingBooking } from './bookingFlowTypes';

export function formatVnExpiryDisplay(utcText: string): string {
  const normalized = utcText.includes('T') ? utcText : `${utcText.replace(' ', 'T')}Z`;
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms)) return utcText;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(ms));
}

export function openHardStopDialog(params: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  useFeedbackStore.getState().openDialog({
    dedupeKey: 'BOOKING_HARD_STOP',
    priority: 0,
    tone: 'warning',
    title: params.title,
    message: params.message,
    dismissible: false,
    confirmLabel: params.confirmLabel,
    onConfirm: params.onConfirm,
  });
}

export function openActivePendingDialog(params: {
  activePending: ActivePendingBooking;
  onContinue: () => void;
  onCancelOld: () => Promise<void>;
}) {
  const expText = formatVnExpiryDisplay(params.activePending.expiresAt);
  useFeedbackStore.getState().openDialog({
    dedupeKey: 'ACTIVE_PENDING_BOOKING',
    priority: 1,
    tone: 'warning',
    title: 'Bạn đang có đơn chờ thanh toán',
    message: `Đơn ${params.activePending.bookingCode} đang chờ chuyển khoản (hạn đến ${expText}). Bạn muốn tiếp tục thanh toán đơn cũ hay hủy đơn cũ để đặt vé mới?`,
    confirmLabel: 'Tiếp tục thanh toán đơn cũ',
    secondaryLabel: 'Hủy đơn cũ để đặt mới',
    cancelLabel: 'Đóng',
    onConfirm: params.onContinue,
    onSecondary: params.onCancelOld,
  });
}

export function openSeatConflictDialog(message: string) {
  useFeedbackStore.getState().openDialog({
    dedupeKey: 'SEAT_UNAVAILABLE',
    priority: 1,
    tone: 'warning',
    title: 'Ghế vừa được khách khác chọn',
    message,
    confirmLabel: 'Chọn ghế khác',
  });
}
