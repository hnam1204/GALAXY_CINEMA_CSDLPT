import { queryAll, queryFirst } from '../lib/db';

export type WebhookOutcome =
  | 'MATCHED'
  | 'OVERPAID_MATCHED'
  | 'UNDERPAID_NEEDS_REFUND'
  | 'LATE_PAYMENT_NEEDS_REFUND'
  | 'UNMATCHED'
  | 'DUPLICATE'
  | 'REJECTED'
  | 'ERROR';

export interface WebhookLogInput {
  provider?: string;
  eventId?: string | null;
  transactionId?: string | null;
  bookingCode?: string | null;
  outcome: WebhookOutcome;
  attempt?: number;
  httpStatus: number;
  errorCode?: string | null;
  requestId?: string | null;
}

export interface WebhookLogItem {
  id: string;
  provider: string;
  eventId: string | null;
  transactionId: string | null;
  bookingCode: string | null;
  outcome: WebhookOutcome;
  attempt: number;
  httpStatus: number;
  errorCode: string | null;
  requestId: string | null;
  receivedAt: string;
}

export interface WebhookLogListFilters {
  page: number;
  limit: number;
  outcome?: WebhookOutcome;
  q?: string;
}

export async function recordWebhookLog(db: D1Database, entry: WebhookLogInput): Promise<void> {
  await db.prepare(
    `INSERT INTO webhook_logs (
       id, provider, event_id, transaction_id, booking_code, outcome,
       attempt, http_status, error_code, request_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    crypto.randomUUID(),
    entry.provider || 'SEPAY',
    entry.eventId ?? null,
    entry.transactionId ?? null,
    entry.bookingCode ?? null,
    entry.outcome,
    Math.max(1, entry.attempt ?? 1),
    entry.httpStatus,
    entry.errorCode ?? null,
    entry.requestId ?? null,
  ).run();
}

export async function listWebhookLogs(
  db: D1Database,
  filters: WebhookLogListFilters,
): Promise<{ items: WebhookLogItem[]; page: number; limit: number; total: number }> {
  const page = Math.max(1, filters.page);
  const limit = Math.min(50, Math.max(1, filters.limit));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.outcome) { clauses.push('outcome = ?'); params.push(filters.outcome); }
  if (filters.q) {
    clauses.push('(event_id = ? OR booking_code = ? OR request_id = ? OR booking_code LIKE ?)');
    params.push(filters.q, filters.q.toUpperCase(), filters.q, `%${filters.q.toUpperCase()}%`);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const [countRow, items] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total FROM webhook_logs ${where}`, ...params),
    queryAll<WebhookLogItem>(
      db,
      `SELECT id, provider, event_id AS eventId, transaction_id AS transactionId,
         booking_code AS bookingCode, outcome, attempt, http_status AS httpStatus,
         error_code AS errorCode, request_id AS requestId, received_at AS receivedAt
       FROM webhook_logs ${where}
       ORDER BY received_at DESC, id DESC LIMIT ? OFFSET ?`,
      ...params, limit, offset,
    ),
  ]);
  return { items, page, limit, total: Number(countRow?.total ?? 0) };
}
