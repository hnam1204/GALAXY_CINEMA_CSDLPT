import { useMutation, useQuery } from '@tanstack/react-query';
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
  return useMutation({ mutationFn: cancelBookingRequest });
}

export function useBookingStatusPolling(bookingCode: string, enabled: boolean) {
  return useQuery({
    queryKey: ['booking-status', bookingCode],
    queryFn: () => fetchBookingStatus(bookingCode),
    enabled: Boolean(bookingCode) && enabled,
    refetchInterval: 3000,
  });
}

export function useBookingDetail(bookingCode: string, enabled: boolean) {
  return useQuery({
    queryKey: ['booking-detail', bookingCode],
    queryFn: () => fetchBookingDetail(bookingCode),
    enabled: Boolean(bookingCode) && enabled,
    retry: false,
  });
}
