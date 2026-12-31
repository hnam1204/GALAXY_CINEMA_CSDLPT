import { useState } from 'react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { formatDateShort } from '@/shared/lib/format';
import { Modal } from '@/shared/ui/Modal';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { AdminAuditLogItem } from '../api/adminApiTypes';
import { useAdminAuditLogs } from '../model/useAdminLogsQueries';
import { AdminPaginationBar } from './AdminPaginationBar';

const ACTIONS = [
  'PAYMENT_ALERT_RESOLVED', 'BOOKING_REFUNDED', 'MANUAL_CHECKIN',
  'SHOWTIME_CREATED', 'MOVIE_CREATED', 'VOUCHER_CREATED', 'VOUCHER_TOGGLED',
];

const TARGET_TYPES = ['booking', 'payment_alert', 'showtime', 'movie', 'voucher', 'user'];

function prettyJson(raw: string | null): string {
  if (!raw) return '(Trống)';
  try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; }
}

export function AdminAuditView() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [q, setQ] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selected, setSelected] = useState<AdminAuditLogItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdminAuditLogs({
    page, limit: 20, action: action || undefined, targetType: targetType || undefined, q: q.trim() || undefined,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="NHẬT KÝ THAO TÁC HỆ THỐNG (AUDIT LOG)" as="h1" />
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600">
          <input type="checkbox" checked={showAdvanced} onChange={(e) => setShowAdvanced(e.target.checked)} className="accent-[#F58020]" />
          Hiện cột nâng cao (IP / Request ID)
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Tìm theo target_id hoặc request_id..."
          className="min-w-[220px] flex-1 rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333] outline-none focus:border-[#F58020]"
        />
        <select aria-label="Lọc hành động" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#333333] outline-none">
          <option value="">Tất cả hành động</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select aria-label="Lọc đối tượng" value={targetType} onChange={(e) => { setTargetType(e.target.value); setPage(1); }} className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#333333] outline-none">
          <option value="">Tất cả đối tượng</option>
          {TARGET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {isLoading ? (
        <QueryLoadingState />
      ) : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <QueryEmptyState message="Chưa có bản ghi audit phù hợp với bộ lọc." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white text-[#333333]">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Thời gian</th>
                  <th className="px-3 py-2.5">Vai trò</th>
                  <th className="px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5">Đối tượng</th>
                  {showAdvanced && <th className="px-3 py-2.5">IP Prefix</th>}
                  {showAdvanced && <th className="px-3 py-2.5">Request ID</th>}
                  <th className="px-3 py-2.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap text-neutral-600">
                      {formatDateShort(item.createdAt)} {item.createdAt.slice(11, 19)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#034EA2]">{item.actorRole}</span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-[#333333]">{item.action}</td>
                    <td className="px-3 py-2.5 text-neutral-600">
                      <span className="font-semibold">{item.targetType}</span>: <span className="font-mono text-[11px]">{item.targetId}</span>
                    </td>
                    {showAdvanced && <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-500">{item.ipPrefix || '—'}</td>}
                    {showAdvanced && <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-500">{item.requestId || '—'}</td>}
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" onClick={() => setSelected(item)} className="rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">
                        Xem JSON
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Chi tiết Audit: ${selected.action}` : ''} maxWidthClass="max-w-2xl">
        {selected && (
          <div className="max-h-[75dvh] space-y-4 overflow-y-auto p-5 text-xs text-[#333333]">
            <p className="text-neutral-600">
              Đối tượng: <strong>{selected.targetType}:{selected.targetId}</strong> · Request ID: <span className="font-mono">{selected.requestId || '—'}</span>
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <p className="font-bold uppercase text-neutral-500">Before JSON</p>
                <pre className="max-h-72 overflow-auto rounded border border-neutral-200 bg-neutral-50 p-3 font-mono text-[11px]">{prettyJson(selected.beforeJson)}</pre>
              </div>
              <div className="space-y-1">
                <p className="font-bold uppercase text-emerald-700">After JSON</p>
                <pre className="max-h-72 overflow-auto rounded border border-emerald-200 bg-emerald-50/50 p-3 font-mono text-[11px]">{prettyJson(selected.afterJson)}</pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
