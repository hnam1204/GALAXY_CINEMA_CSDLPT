import { Eye } from 'lucide-react';
import type { AdminShowtimeRecord } from '../../api/adminCatalogApi';
import { AdminEmptyState, AdminStatusBadge, ShowtimeStatusBadge, formatDateVN, formatNumberVN } from '../kit';

function addMinutes(timeStr: string, mins: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = ((h || 0) * 60 + (m || 0) + mins) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

interface Props {
  items: AdminShowtimeRecord[];
  onInspectSeats: (row: AdminShowtimeRecord) => void;
}

export function AdminShowtimeTimelineView({ items, onInspectSeats }: Props) {
  if (items.length === 0) return <AdminEmptyState message="Không có suất chiếu nào để hiển thị trên Timeline." />;

  const groups = new Map<string, { label: string; sub: string; rows: AdminShowtimeRecord[] }>();
  for (const row of items) {
    const key = `${row.showDate}__${row.roomId}`;
    const existing = groups.get(key);
    if (existing) existing.rows.push(row);
    else groups.set(key, { label: `${row.cinemaName} · ${row.roomName}`, sub: formatDateVN(row.showDate), rows: [row] });
  }

  return (
    <div className="space-y-3">
      {Array.from(groups.entries()).map(([key, g]) => {
        const sorted = [...g.rows].sort((a, b) => a.showTime.localeCompare(b.showTime));
        return (
          <div key={key} className="adm-surface rounded-xl border p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#034EA2]">{g.label}</p>
              <span className="adm-muted text-[11px] font-semibold tabular-nums">{g.sub} · {sorted.length} suất</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {sorted.map((row) => {
                const endTime = addMinutes(row.showTime, row.movieDuration || 115);
                const pct = Math.min(100, Math.round((row.soldSeatsCount / Math.max(1, row.totalSeats)) * 100));
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onInspectSeats(row)}
                    className="adm-subtle group flex min-w-[210px] max-w-[260px] flex-1 flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors hover:border-[#F58020]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold tabular-nums text-[#F58020]">{row.showTime} – {endTime}</span>
                      <ShowtimeStatusBadge status={row.status} />
                    </div>
                    <p className="truncate text-xs font-bold">{row.movieName}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <AdminStatusBadge label={row.format} tone="blue" dot={false} />
                      <span className="adm-muted inline-flex items-center gap-1 font-semibold tabular-nums">
                        <Eye className="h-3 w-3" /> {formatNumberVN(row.soldSeatsCount)}/{formatNumberVN(row.totalSeats)} ({pct}%)
                      </span>
                    </div>
                    <div className="adm-surface h-1.5 w-full overflow-hidden rounded-full">
                      <div className="h-full rounded-full bg-[#F58020]" style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
