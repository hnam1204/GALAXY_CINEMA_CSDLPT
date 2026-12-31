import { Activity, X } from 'lucide-react';
import { formatDateShort } from '@/shared/lib/format';
import { useAdminAuditLogs, useAdminWebhookLogs } from '../model/useAdminLogsQueries';

interface AdminActivityDrawerProps {
  open: boolean;
  isDark: boolean;
  onClose: () => void;
}

export function AdminActivityDrawer({ open, isDark, onClose }: AdminActivityDrawerProps) {
  const auditQuery = useAdminAuditLogs({ page: 1, limit: 5 }, open);
  const webhookQuery = useAdminWebhookLogs({ page: 1, limit: 5 }, open);

  if (!open) return null;

  const panelClass = isDark
    ? 'bg-slate-900 text-slate-100 border-slate-800'
    : 'bg-white text-[#333333] border-neutral-200';
  const itemBg = isDark ? 'border-slate-800 bg-slate-800/60' : 'border-neutral-200 bg-neutral-50';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';

  const events = [
    ...(auditQuery.data?.items ?? []).map((a) => ({
      id: `a-${a.id}`,
      kind: 'AUDIT',
      title: a.action,
      detail: `${a.targetType}:${a.targetId}`,
      time: a.createdAt,
    })),
    ...(webhookQuery.data?.items ?? []).map((w) => ({
      id: `w-${w.id}`,
      kind: 'WEBHOOK',
      title: w.outcome,
      detail: w.bookingCode || w.eventId || `HTTP ${w.httpStatus}`,
      time: w.receivedAt,
    })),
  ]
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <aside className={`relative z-10 flex h-[100dvh] w-80 max-w-[90vw] flex-col border-l shadow-xl ${panelClass}`}>
        <div className={`flex items-center justify-between border-b px-4 py-3 ${isDark ? 'border-slate-800' : 'border-neutral-200'}`}>
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase">
            <Activity className="h-4 w-4 text-[#F58020]" /> Hoạt động gần đây
          </span>
          <button type="button" onClick={onClose} aria-label="Đóng ngăn kéo hoạt động" className="rounded p-1 hover:bg-black/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
          {auditQuery.isLoading || webhookQuery.isLoading ? (
            <p className={muted}>Đang tải sự kiện mới nhất...</p>
          ) : events.length === 0 ? (
            <p className={muted}>Chưa có sự kiện nào được ghi nhận.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className={`space-y-1 rounded border p-2.5 ${itemBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ev.kind === 'AUDIT' ? 'bg-blue-500/15 text-[#034EA2]' : 'bg-orange-500/15 text-[#F58020]'}`}>
                    {ev.kind}
                  </span>
                  <span className={`text-[10px] ${muted}`}>{formatDateShort(ev.time)} {ev.time.slice(11, 16)}</span>
                </div>
                <p className="font-bold">{ev.title}</p>
                <p className={`truncate text-[11px] ${muted}`}>{ev.detail}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
