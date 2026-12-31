import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelAdminOrderRequest,
  fetchAdminOrderDetail,
  fetchAdminOrders,
  fetchAdminRevenueSummary,
  refundAdminOrderRequest,
  type AdminOrdersQueryParams,
} from '../api/adminOrdersApi';

export function useAdminOrders(params: AdminOrdersQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: ({ signal }) => fetchAdminOrders(params, signal),
    enabled,
  });
}

export function useAdminOrderDetail(code: string | null) {
  return useQuery({
    queryKey: ['admin', 'order-detail', code],
    queryFn: ({ signal }) => fetchAdminOrderDetail(code || '', signal),
    enabled: Boolean(code),
  });
}

export function useCancelAdminOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { code: string; reason: string }) => cancelAdminOrderRequest(vars.code, vars.reason),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'order-detail'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'revenue'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
    ]),
  });
}

export function useRefundAdminOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { code: string; reason: string; refundReference?: string }) =>
      refundAdminOrderRequest(vars.code, { reason: vars.reason, refundReference: vars.refundReference }),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'order-detail'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'revenue'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
    ]),
  });
}

export function useAdminRevenueSummary(
  params: { dateFrom?: string; dateTo?: string; cinemaId?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ['admin', 'revenue', params],
    queryFn: ({ signal }) => fetchAdminRevenueSummary(params, signal),
    enabled,
  });
}
