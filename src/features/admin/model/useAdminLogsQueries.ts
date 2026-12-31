import { useQuery } from '@tanstack/react-query';
import {
  fetchAdminAuditLogs,
  fetchAdminWebhookLogs,
  type AuditLogsQueryParams,
  type WebhookLogsQueryParams,
} from '../api/adminLogsApi';

export function useAdminAuditLogs(params: AuditLogsQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', params],
    queryFn: ({ signal }) => fetchAdminAuditLogs(params, signal),
    enabled,
  });
}

export function useAdminWebhookLogs(params: WebhookLogsQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'webhook-logs', params],
    queryFn: ({ signal }) => fetchAdminWebhookLogs(params, signal),
    enabled,
  });
}
