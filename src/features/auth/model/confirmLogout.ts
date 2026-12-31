import { useFeedbackStore } from '@/shared/feedback';

export function confirmLogoutDialog(onConfirmLogout: () => void) {
  useFeedbackStore.getState().openDialog({
    dedupeKey: 'CONFIRM_LOGOUT',
    priority: 1,
    tone: 'warning',
    title: 'Đăng xuất tài khoản?',
    message: 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản thành viên CINEMAVERSE?',
    confirmLabel: 'Đăng xuất',
    cancelLabel: 'Ở lại',
    onConfirm: () => {
      onConfirmLogout();
    },
  });
}
