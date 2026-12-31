import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMemberStars, fetchMemberTickets, fetchStarsHistory, fetchTicketDetail, redeemStarsRequest } from '@/features/auth/api/authApi';
import { authKeys } from '@/features/auth/model/useAuthQueries';

export function useMemberTickets(enabled = true) {
  return useInfiniteQuery({
    queryKey: authKeys.tickets, enabled, initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => fetchMemberTickets(pageParam, signal),
    getNextPageParam: ({ page, limit, total }) => page * limit < total ? page + 1 : undefined,
  });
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
