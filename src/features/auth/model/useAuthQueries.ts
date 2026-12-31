import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFeedbackStore } from '@/shared/feedback';
import {
  changePasswordRequest, fetchCurrentUser, fetchMemberStars, fetchMemberTickets,
  fetchStarsHistory, fetchTicketDetail, forgotPasswordRequest, loginRequest,
  logoutRequest, redeemStarsRequest, registerRequest, updateProfileRequest,
} from '../api/authApi';
import { useAuthStore } from './authStore';

export const authKeys = {
  me: ['auth', 'me'] as const,
  tickets: ['member', 'tickets'] as const,
  starsHistory: ['member', 'stars-history'] as const,
  stars: ['member', 'stars'] as const,
  ticketDetail: (code: string) => ['member', 'ticket-detail', code] as const,
};

export function useCurrentUser() {
  return useQuery({ queryKey: authKeys.me, queryFn: fetchCurrentUser, retry: false, staleTime: 1000 * 60 * 5 });
}

export function useMemberTickets(enabled = true) {
  return useQuery({ queryKey: authKeys.tickets, queryFn: fetchMemberTickets, enabled });
}

export function useTicketDetailQuery(bookingCode: string | null) {
  return useQuery({
    queryKey: authKeys.ticketDetail(bookingCode || ''),
    queryFn: () => fetchTicketDetail(bookingCode || ''),
    enabled: Boolean(bookingCode),
  });
}

export function useStarsHistory(enabled = true) {
  return useQuery({ queryKey: authKeys.starsHistory, queryFn: fetchStarsHistory, enabled });
}

export function useMemberStars(enabled = true) {
  return useQuery({ queryKey: authKeys.stars, queryFn: fetchMemberStars, enabled });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      qc.setQueryData(authKeys.me, user);
      qc.invalidateQueries({ queryKey: authKeys.tickets });
      qc.invalidateQueries({ queryKey: authKeys.starsHistory });
      qc.invalidateQueries({ queryKey: authKeys.stars });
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
      qc.setQueryData(authKeys.me, user);
      qc.invalidateQueries({ queryKey: authKeys.tickets });
      qc.invalidateQueries({ queryKey: authKeys.starsHistory });
      qc.invalidateQueries({ queryKey: authKeys.stars });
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
    onSuccess: () => {
      qc.setQueryData(authKeys.me, null);
      qc.removeQueries({ queryKey: authKeys.tickets });
      qc.removeQueries({ queryKey: authKeys.starsHistory });
      qc.removeQueries({ queryKey: authKeys.stars });
    },
  });
}

export function useForgotPasswordMutation() { return useMutation({ mutationFn: forgotPasswordRequest }); }
export function useUpdateProfileMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: updateProfileRequest, onSuccess: (user) => { qc.setQueryData(authKeys.me, user); } });
}
export function useChangePasswordMutation() { return useMutation({ mutationFn: changePasswordRequest }); }
export function useRedeemStarsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: redeemStarsRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: authKeys.me });
      qc.invalidateQueries({ queryKey: authKeys.stars });
      qc.invalidateQueries({ queryKey: authKeys.starsHistory });
    },
  });
}
