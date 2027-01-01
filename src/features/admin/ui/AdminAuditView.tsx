import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import type { AdminAuditLogItem } from '../api/adminApiTypes';
import { useAdminAuditLogs } from '../model/useAdminLogsQueries';
import { AdminPaginationBar } from './AdminPaginationBar';
import {
  ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS,
  AdminEmptyState, AdminModalFrame, AdminPageHeader, AdminStatusBadge, AdminTableShell,
  formatDateVN, formatNumberVN,
} from './kit';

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
      <AdminPageHeader
        title="Nhật Ký Thao Tác Hệ Thống (Audit Log)"
        description="Theo dõi lịch sử thao tác quản trị (append-only, đã khử PII/secret)."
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
          placeholder="Tìm theo target_id hoặc request_id..."
          aria-label="Tìm audit log"
          className={`${ADM_INPUT_CLS} min-w-[220px] flex-1`}
        />
        <select aria-label="Lọc hành động" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className={`${ADM_SELECT_CLS} max-w-[230px]`}>
          <option value="">Tất cả hành động</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select aria-label="Lọc đối tượng" value={targetType} onChange={(e) => { setTargetType(e.target.value); setPage(1); }} className={`${ADM_SELECT_CLS} max-w-[190px]`}>
          <option value="">Tất cả đối tượng</option>
          {TARGET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <AdminEmptyState message="Chưa có bản ghi audit phù hợp với bộ lọc." />
      ) : (
        <>
          <AdminTableShell>
            <table className="w-full text-left text-xs">
              <thead className={ADM_THEAD_CLS}>
                <tr>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Hành động</th>
                  <th className="px-4 py-3">Đối tượng</th>
                  {showAdvanced && <th className="px-4 py-3">IP Prefix</th>}
                  {showAdvanced && <th className="px-4 py-3">Request ID</th>}
                  <th className="px-4 py-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className={ADM_TBODY_CLS}>
                {data.items.map((item) => (
                  <tr key={item.id} className="adm-row transition-colors">
                    <td className="adm-muted whitespace-nowrap px-4 py-3 tabular-nums">
                      {formatDateVN(item.createdAt)} {item.createdAt.slice(11, 19)}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge label={item.actorRole} tone={item.actorRole === 'ADMIN' ? 'blue' : 'purple'} dot={false} />
                    </td>
                    <td className="px-4 py-3 font-bold">{item.action}</td>
                    <td className="adm-muted px-4 py-3">
                      <span className="font-semibold text-[var(--adm-text)]">{item.targetType}</span>: <span className="font-mono text-[11px]">{item.targetId}</span>
                    </td>
                    {showAdvanced && <td className="adm-muted px-4 py-3 font-mono text-[11px]">{item.ipPrefix || '—'}</td>}
                    {showAdvanced && <td className="adm-muted px-4 py-3 font-mono text-[11px]">{item.requestId || '—'}</td>}
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setSelected(item)} className="rounded-lg border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-[#034EA2]/10">
                        Xem JSON
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableShell>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}

      <AdminModalFrame
        open={Boolean(selected)} onClose={() => setSelected(null)} size="lg"
        title={selected ? `Chi tiết Audit: ${selected.action}` : ''}
        subtitle={selected ? `${selected.targetType}:${selected.targetId} · Request ID: ${selected.requestId || '—'}` : undefined}
        footer={<button type="button" onClick={() => setSelected(null)} className={ADM_BTN_OUTLINE}>Đóng</button>}
      >
        {selected && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <p className="adm-muted font-bold uppercase">Before JSON</p>
              <pre className="adm-subtle max-h-72 overflow-auto rounded-lg border p-3 font-mono text-[11px]">{prettyJson(selected.beforeJson)}</pre>
            </div>
            <div className="space-y-1.5">
              <p className="font-bold uppercase text-emerald-600">After JSON</p>
              <pre className="adm-subtle max-h-72 overflow-auto rounded-lg border border-emerald-500/30 p-3 font-mono text-[11px]">{prettyJson(selected.afterJson)}</pre>
            </div>
          </div>
        )}
      </AdminModalFrame>
    </div>
  );
}
