import { httpClient } from '@/shared/api/httpClient';
import type { AdminAuditLogItem, AdminWebhookLogItem, PaginatedAdminList } from './adminApiTypes';

export interface AuditLogsQueryParams {
  page?: number;
  limit?: number;
  action?: string;
  targetType?: string;
  q?: string;
}

export interface WebhookLogsQueryParams {
  page?: number;
  limit?: number;
  outcome?: string;
  q?: string;
}

function toSearchParams(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== '') qs.set(k, String(v).trim());
  }
  const built = qs.toString();
  return built ? `?${built}` : '';
}

export function fetchAdminAuditLogs(params: AuditLogsQueryParams, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminAuditLogItem>>(
    `/api/admin/audit-logs${toSearchParams({ ...params })}`,
    { signal },
  );
}

export function fetchAdminWebhookLogs(params: WebhookLogsQueryParams, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminWebhookLogItem>>(
    `/api/admin/webhook-logs${toSearchParams({ ...params })}`,
    { signal },
  );
}
