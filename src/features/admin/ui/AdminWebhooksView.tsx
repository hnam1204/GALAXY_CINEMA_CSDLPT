import { useState } from 'react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { formatDateShort } from '@/shared/lib/format';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useAdminWebhookLogs } from '../model/useAdminLogsQueries';
import { AdminPaginationBar } from './AdminPaginationBar';

const OUTCOMES = [
  'MATCHED', 'OVERPAID_MATCHED', 'UNDERPAID_NEEDS_REFUND',
  'LATE_PAYMENT_NEEDS_REFUND', 'UNMATCHED', 'DUPLICATE', 'REJECTED', 'ERROR',
];

const OUTCOME_BADGE: Record<string, string> = {
  MATCHED: 'bg-emerald-50 text-emerald-700',
  OVERPAID_MATCHED: 'bg-amber-50 text-amber-700',
  UNDERPAID_NEEDS_REFUND: 'bg-red-50 text-red-700',
  LATE_PAYMENT_NEEDS_REFUND: 'bg-red-50 text-red-700',
  UNMATCHED: 'bg-neutral-100 text-neutral-600',
  DUPLICATE: 'bg-blue-50 text-[#034EA2]',
  REJECTED: 'bg-red-100 text-red-800',
  ERROR: 'bg-red-100 text-red-800',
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="NHẬT KÝ WEBHOOK SEPAY" as="h1" />
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600">
          <input type="checkbox" checked={showAdvanced} onChange={(e) => setShowAdvanced(e.target.checked)} className="accent-[#F58020]" />
          Hiện cột nâng cao (request_id)
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Tìm theo mã vé (GLX...), event_id hoặc request_id..."
          className="min-w-[240px] flex-1 rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333] outline-none focus:border-[#F58020]"
        />
        <select
          aria-label="Lọc kết quả webhook"
          value={outcome}
          onChange={(e) => { setOutcome(e.target.value); setPage(1); }}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#333333] outline-none focus:border-[#F58020]"
        >
          <option value="">Tất cả kết quả</option>
          {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>

      {isLoading ? (
        <QueryLoadingState />
      ) : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <QueryEmptyState message="Chưa có nhật ký webhook phù hợp với bộ lọc." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white text-[#333333]">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Thời gian</th>
                  <th className="px-3 py-2.5">Kết quả</th>
                  <th className="px-3 py-2.5">Mã vé</th>
                  <th className="px-3 py-2.5">Event ID</th>
                  <th className="px-3 py-2.5">HTTP / Lần thử</th>
                  <th className="px-3 py-2.5">Mã lỗi</th>
                  {showAdvanced && <th className="px-3 py-2.5">Request ID</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap text-neutral-600">
                      {formatDateShort(item.receivedAt)} {item.receivedAt.slice(11, 19)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${OUTCOME_BADGE[item.outcome] || 'bg-neutral-100'}`}>
                        {item.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-[#034EA2]">{item.bookingCode || '—'}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-600">{item.eventId || '—'}</td>
                    <td className="px-3 py-2.5 text-neutral-600">{item.httpStatus} · #{item.attempt}</td>
                    <td className="px-3 py-2.5 text-red-600">{item.errorCode || '—'}</td>
                    {showAdvanced && <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-500">{item.requestId || '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
