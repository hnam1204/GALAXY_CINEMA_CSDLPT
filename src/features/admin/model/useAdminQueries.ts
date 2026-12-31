import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  checkinTicketRequest,
  createAdminShowtimeRequest,
  createAdminVoucherRequest,
  fetchAdminMovies,
  fetchAdminPaymentAlerts,
  fetchAdminRooms,
  fetchAdminStats,
  fetchAdminVouchers,
  toggleAdminVoucherRequest,
  resolveAdminPaymentAlertRequest,
} from '../api/adminApi';

export const adminKeys = {
  stats: ['admin', 'stats'] as const,
  movies: ['admin', 'movies'] as const,
  vouchers: ['admin', 'vouchers'] as const,
  paymentAlerts: ['admin', 'payment-alerts'] as const,
};

export function useAdminStats(enabled = true) {
  return useQuery({ queryKey: adminKeys.stats, queryFn: fetchAdminStats, enabled });
}

export function useAdminMovies(enabled = true) {
  return useQuery({ queryKey: adminKeys.movies, queryFn: fetchAdminMovies, enabled });
}

export function useAdminRooms(cinemaId: string) {
  return useQuery({
    queryKey: ['admin', 'rooms', cinemaId],
    queryFn: ({ signal }) => fetchAdminRooms(cinemaId, signal),
    enabled: Boolean(cinemaId),
  });
}

export function useAdminVouchers(enabled = true) {
  return useQuery({ queryKey: adminKeys.vouchers, queryFn: fetchAdminVouchers, enabled });
}

export function useCheckinMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: checkinTicketRequest,
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: adminKeys.stats }),
      qc.invalidateQueries({ queryKey: adminKeys.paymentAlerts }),
      qc.invalidateQueries({ queryKey: ['member'] }),
    ]),
  });
}

export function useCreateShowtimeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAdminShowtimeRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['showtimes'] }),
  });
}

export function useCreateVoucherMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAdminVoucherRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.vouchers }),
  });
}

export function useToggleVoucherMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { code: string; isActive: boolean }) =>
      toggleAdminVoucherRequest(vars.code, vars.isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.vouchers }),
  });
}

export function useAdminPaymentAlerts(enabled = true) {
  return useQuery({ queryKey: adminKeys.paymentAlerts, queryFn: fetchAdminPaymentAlerts, enabled });
}

export function useResolveAdminPaymentAlertMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; note: string; markRefunded: boolean }) =>
      resolveAdminPaymentAlertRequest(vars.id, { note: vars.note, markRefunded: vars.markRefunded }),
    onSettled: (result) => Promise.all([
      qc.invalidateQueries({ queryKey: adminKeys.paymentAlerts }),
      ...(result?.refunded ? ['admin', 'member', 'booking-detail', 'booking-status', 'showtimes', 'showtime-seats', 'auth']
        .map((key) => qc.invalidateQueries({ queryKey: [key] })) : []),
    ]),
  });
}
