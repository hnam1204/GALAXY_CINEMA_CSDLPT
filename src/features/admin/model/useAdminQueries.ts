import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  checkinTicketRequest,
  createAdminShowtimeRequest,
  createAdminVoucherRequest,
  fetchAdminMovies,
  fetchAdminPaymentAlerts,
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

export function useAdminVouchers(enabled = true) {
  return useQuery({ queryKey: adminKeys.vouchers, queryFn: fetchAdminVouchers, enabled });
}

export function useCheckinMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: checkinTicketRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.stats }),
  });
}

export function useCreateShowtimeMutation() {
  return useMutation({ mutationFn: createAdminShowtimeRequest });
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
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.paymentAlerts }),
  });
}
