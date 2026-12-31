import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/httpClient';
import {
  createBookingRequest,
  cancelBookingRequest,
  fetchBookingDetail,
  fetchBookingStatus,
  fetchShowtimeSeats,
  holdSeatsRequest,
  quoteBookingRequest,
  releaseSeatsRequest,
} from '../api/bookingApi';

export function useShowtimeSeats(showtimeId: string, holdToken?: string) {
  return useQuery({
    queryKey: ['showtime-seats', showtimeId, holdToken || ''],
    queryFn: () => fetchShowtimeSeats(showtimeId, holdToken || undefined),
    enabled: Boolean(showtimeId),
    staleTime: 10_000,
  });
}

export function useHoldSeatsMutation() {
  return useMutation({
    mutationFn: (vars: { showtimeId: string; seats: string[]; holdToken?: string }) =>
      holdSeatsRequest(vars.showtimeId, vars.seats, vars.holdToken),
  });
}

export function useReleaseSeatsMutation() {
  return useMutation({
    mutationFn: (vars: { showtimeId: string; holdToken: string }) =>
      releaseSeatsRequest(vars.showtimeId, vars.holdToken),
  });
}

export function useBookingQuoteMutation() {
  return useMutation({ mutationFn: quoteBookingRequest });
}

export function useCreateBookingMutation() {
  return useMutation({ mutationFn: createBookingRequest });
}

export function useCancelBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cancelBookingRequest,
    onSuccess: (_, code) => {
      qc.removeQueries({ queryKey: ['booking-detail', code] });
      qc.removeQueries({ queryKey: ['booking-status', code] });
      void qc.invalidateQueries({ queryKey: ['member'] });
      void qc.invalidateQueries({ queryKey: ['showtime-seats'] });
    },
  });
}

function retryRead(count: number, error: unknown) {
  return count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500);
}

export function useBookingStatusPolling(bookingCode: string, enabled: boolean) {
  return useQuery({
    queryKey: ['booking-status', bookingCode],
    queryFn: () => fetchBookingStatus(bookingCode),
    enabled: Boolean(bookingCode) && enabled,
    staleTime: 0,
    retry: retryRead,
    refetchInterval: (query) => {
      if (query.state.status === 'error') return false;
      return !query.state.data || query.state.data.status === 'PENDING' ? 3000 : false;
    },
  });
}

export function useBookingDetail(bookingCode: string, enabled: boolean) {
  return useQuery({
    queryKey: ['booking-detail', bookingCode],
    queryFn: () => fetchBookingDetail(bookingCode),
    enabled: Boolean(bookingCode) && enabled,
    staleTime: 0,
    retry: retryRead,
  });
}
