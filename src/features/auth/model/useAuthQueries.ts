import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFeedbackStore } from '@/shared/feedback';
import {
  fetchCurrentUser,
  fetchMemberTickets,
  fetchStarsHistory,
  forgotPasswordRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
  updateProfileRequest,
} from '../api/authApi';
import { useAuthStore } from './authStore';

export const authKeys = {
  me: ['auth', 'me'] as const,
  tickets: ['member', 'tickets'] as const,
  starsHistory: ['member', 'stars-history'] as const,
};

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}

export function useMemberTickets(enabled = true) {
  return useQuery({
    queryKey: authKeys.tickets,
    queryFn: fetchMemberTickets,
    enabled,
  });
}

export function useStarsHistory(enabled = true) {
  return useQuery({
    queryKey: authKeys.starsHistory,
    queryFn: fetchStarsHistory,
    enabled,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const closeAuthModal = useAuthStore((state) => state.closeAuthModal);
  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
      queryClient.invalidateQueries({ queryKey: authKeys.tickets });
      queryClient.invalidateQueries({ queryKey: authKeys.starsHistory });
      closeAuthModal(true);
    },
  });
}

export function useRegisterMutation() {
  const queryClient = useQueryClient();
  const closeAuthModal = useAuthStore((state) => state.closeAuthModal);
  return useMutation({
    mutationFn: registerRequest,
    onSuccess: (user) => {
      const pendingAction = useAuthStore.getState().pendingAction;
      queryClient.setQueryData(authKeys.me, user);
      queryClient.invalidateQueries({ queryKey: authKeys.tickets });
      queryClient.invalidateQueries({ queryKey: authKeys.starsHistory });
      closeAuthModal(true);
      const { pushToast, openDialog } = useFeedbackStore.getState();
      if (pendingAction === 'HOLD_AND_CONTINUE') {
        pushToast({ tone: 'success', message: 'Đăng ký thành công (+20 Stars)! Đang giữ ghế cho bạn...' });
      } else {
        openDialog({
          dedupeKey: 'WELCOME_REGISTER',
          priority: 2,
          tone: 'success',
          title: 'Chào mừng thành viên CINEMAVERSE!',
          message: `Đăng ký thành công cho ${user.name}. Bạn được tặng +20 Stars chào mừng để đổi ưu đãi đặt vé.`,
          confirmLabel: 'Bắt đầu khám phá',
        });
      }
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me, null);
      queryClient.removeQueries({ queryKey: authKeys.tickets });
      queryClient.removeQueries({ queryKey: authKeys.starsHistory });
    },
  });
}

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: forgotPasswordRequest });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfileRequest,
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}
