import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminWebhookLogs } from '../model/useAdminLogsQueries';
import { AdminPaginationBar } from './AdminPaginationBar';
import {
  ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS,
  AdminEmptyState, AdminPageHeader, AdminStatusBadge, AdminTableShell,
  formatDateVN, formatNumberVN, type BadgeTone,
} from './kit';

const OUTCOMES = [
  'MATCHED', 'OVERPAID_MATCHED', 'UNDERPAID_NEEDS_REFUND',
  'LATE_PAYMENT_NEEDS_REFUND', 'UNMATCHED', 'DUPLICATE', 'REJECTED', 'ERROR',
];

const OUTCOME_TONE: Record<string, BadgeTone> = {
  MATCHED: 'emerald', OVERPAID_MATCHED: 'amber', UNDERPAID_NEEDS_REFUND: 'red',
  LATE_PAYMENT_NEEDS_REFUND: 'red', UNMATCHED: 'neutral', DUPLICATE: 'blue',
  REJECTED: 'red', ERROR: 'red',
};

export function AdminWebhooksView() {
  const [page, setPage] = useState(1);
  const [outcome, setOutcome] = useState('');
  const [q, setQ] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { data, isLoading, isError, error, refetch } = useAdminWebhookLogs({
    page, limit: 20, outcome: outcome || undefined, q: q.trim() || undefined,
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Nhật Ký Webhook SePay"
        description="Lịch sử toàn bộ webhook ngân hàng SePay, mã lỗi và số lần thử."
        badge={data ? `${formatNumberVN(data.total)} bản ghi` : undefined}
        actions={
          <button type="button" onClick={() => setShowAdvanced((v) => !v)} className={`${ADM_BTN_OUTLINE} ${showAdvanced ? 'border-[#F58020] text-[#F58020]' : ''}`}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> {showAdvanced ? 'Ẩn cột nâng cao' : 'Cột nâng cao'}
          </button>
        }
      />

      <div className="flex flex-wrap gap-2.5">
        <input
          type="text"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Tìm theo mã vé (GLX...), event_id hoặc request_id..."
          aria-label="Tìm nhật ký webhook"
          className={`${ADM_INPUT_CLS} min-w-[240px] flex-1`}
        />
        <select
          aria-label="Lọc kết quả webhook"
          value={outcome}
          onChange={(e) => { setOutcome(e.target.value); setPage(1); }}
          className={`${ADM_SELECT_CLS} max-w-[240px]`}
        >
          <option value="">Tất cả kết quả</option>
          {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <AdminEmptyState message="Chưa có nhật ký webhook phù hợp với bộ lọc." />
      ) : (
        <>
          <AdminTableShell>
            <table className="w-full text-left text-xs">
              <thead className={ADM_THEAD_CLS}>
                <tr>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Kết quả</th>
                  <th className="px-4 py-3">Mã vé</th>
                  <th className="px-4 py-3">Event ID</th>
                  <th className="px-4 py-3">HTTP / Lần thử</th>
                  <th className="px-4 py-3">Mã lỗi</th>
                  {showAdvanced && <th className="px-4 py-3">Request ID</th>}
                </tr>
              </thead>
              <tbody className={ADM_TBODY_CLS}>
                {data.items.map((item) => (
                  <tr key={item.id} className="adm-row transition-colors">
                    <td className="adm-muted whitespace-nowrap px-4 py-3 tabular-nums">
                      {formatDateVN(item.receivedAt)} {item.receivedAt.slice(11, 19)}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge label={item.outcome} tone={OUTCOME_TONE[item.outcome] ?? 'neutral'} dot={false} />
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#034EA2]">{item.bookingCode || '—'}</td>
                    <td className="adm-muted px-4 py-3 font-mono text-[11px]">{item.eventId || '—'}</td>
                    <td className="adm-muted px-4 py-3 tabular-nums">{item.httpStatus} · #{item.attempt}</td>
                    <td className="px-4 py-3 font-semibold text-red-500">{item.errorCode || '—'}</td>
                    {showAdvanced && <td className="adm-muted px-4 py-3 font-mono text-[11px]">{item.requestId || '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableShell>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
