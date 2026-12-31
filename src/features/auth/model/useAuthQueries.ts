import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { MemberUser } from '@/shared/types/auth';
import { cancelSessionRequests } from '@/shared/api/requestLifecycle';
import { useFeedbackStore } from '@/shared/feedback';
import {
  changePasswordRequest, fetchCurrentUser, forgotPasswordRequest, loginRequest,
  logoutRequest, registerRequest, updateProfileRequest,
} from '../api/authApi';
import { useAuthStore } from './authStore';

export const authKeys = {
  me: ['auth', 'me'] as const,
  tickets: ['member', 'tickets'] as const,
  starsHistory: ['member', 'stars-history'] as const,
  stars: ['member', 'stars'] as const,
  ticketDetail: (code: string) => ['member', 'ticket-detail', code] as const,
};

export function setCurrentSession(queryClient: QueryClient, user: MemberUser | null) {
  const previous = queryClient.getQueryData<MemberUser | null>(authKeys.me);
  // Preserve a guest's seat selection only on their first sign-in.
  if (!user || (previous && (previous.id !== user.id || previous.role !== user.role))) {
    queryClient.clear();
    cancelSessionRequests();
    useAuthStore.getState().closeAuthModal();
    useAuthStore.setState((state) => ({ sessionVersion: state.sessionVersion + 1 }));
    const feedback = useFeedbackStore.getState();
    feedback.closeDialog();
    feedback.toasts.forEach(({ id }) => feedback.dismissToast(id));
  } else {
    void queryClient.cancelQueries({ queryKey: authKeys.me });
  }
  queryClient.setQueryData(authKeys.me, user);
}

export function useCurrentUser() {
  const qc = useQueryClient();
  return useQuery({
    queryKey: authKeys.me, retry: false,
    queryFn: async ({ signal }) => {
      const user = await fetchCurrentUser(signal);
      const old = qc.getQueryData<MemberUser | null>(authKeys.me);
      if (!signal.aborted && old && (old.id !== user?.id || old.role !== user.role)) setCurrentSession(qc, user);
      return user;
    },
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      setCurrentSession(qc, user);
      void qc.invalidateQueries({ queryKey: ['member'] });
      closeAuthModal(true);
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  return useMutation({
    mutationFn: registerRequest,
    onSuccess: (user) => {
      const pendingAction = useAuthStore.getState().pendingAction;
      setCurrentSession(qc, user);
      void qc.invalidateQueries({ queryKey: ['member'] });
      closeAuthModal(true);
      const { pushToast, openDialog } = useFeedbackStore.getState();
      if (pendingAction === 'HOLD_AND_CONTINUE') {
        pushToast({ tone: 'success', message: 'Đăng ký thành công (+20 Stars)! Đang giữ ghế cho bạn...' });
      } else {
        openDialog({
          dedupeKey: 'WELCOME_REGISTER', priority: 2, tone: 'success',
          title: 'Chào mừng thành viên CINEMAVERSE!',
          message: `Đăng ký thành công cho ${user.name}. Bạn được tặng +20 Stars chào mừng để đổi ưu đãi đặt vé.`,
          confirmLabel: 'Bắt đầu khám phá',
        });
      }
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => setCurrentSession(qc, null),
  });
}

export function useForgotPasswordMutation() { return useMutation({ mutationFn: forgotPasswordRequest }); }
export function useUpdateProfileMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateProfileRequest,
    onSuccess: (user) => {
      if (qc.getQueryData<MemberUser | null>(authKeys.me)?.id === user.id) setCurrentSession(qc, user);
    },
  });
}
export function useChangePasswordMutation() { return useMutation({ mutationFn: changePasswordRequest }); }
