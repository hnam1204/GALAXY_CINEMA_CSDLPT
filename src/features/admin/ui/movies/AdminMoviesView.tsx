import { useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { AdminMovieRecord } from '../../api/adminCatalogApi';
import { useAdminMoviesPaged } from '../../model/useAdminCatalogQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import { AdminMovieFormModal } from './AdminMovieFormModal';

const STATUS_LABEL: Record<string, string> = { showing: 'Đang chiếu', comingSoon: 'Sắp chiếu', ended: 'Ngừng chiếu' };

export function AdminMoviesView() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('ALL');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [q, setQ] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminMovieRecord | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdminMoviesPaged({
    page, status, isFeatured: onlyFeatured ? true : undefined, q: q.trim() || undefined,
  });

  const chips = [
    { id: 'ALL', label: `Tất cả (${data?.statusCounts?.ALL ?? 0})` },
    { id: 'showing', label: `Đang chiếu (${data?.statusCounts?.showing ?? 0})` },
    { id: 'comingSoon', label: `Sắp chiếu (${data?.statusCounts?.comingSoon ?? 0})` },
    { id: 'ended', label: `Ngừng chiếu (${data?.statusCounts?.ended ?? 0})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="QUẢN LÝ PHIM" as="h1" />
        <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>
          <Plus className="mr-1 h-4 w-4" /> Thêm phim mới
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={() => { setStatus(c.id); setOnlyFeatured(false); setPage(1); }}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${!onlyFeatured && status === c.id ? 'bg-[#F58020] text-white' : 'border border-neutral-200 bg-white text-[#4A4A4A]'}`}>
            {c.label}
          </button>
        ))}
        <button type="button" onClick={() => { setOnlyFeatured((v) => !v); setPage(1); }}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors ${onlyFeatured ? 'bg-[#034EA2] text-white' : 'border border-neutral-200 bg-white text-[#4A4A4A]'}`}>
          <Star className="h-3 w-3" /> Nổi bật ({data?.statusCounts?.featured ?? 0})
        </button>
      </div>

      <input type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm theo tên phim hoặc slug..." className="w-full max-w-md rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333] outline-none focus:border-[#F58020]" />

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <QueryEmptyState message="Không có phim nào khớp bộ lọc." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white text-[#333333]">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Phim</th>
                  <th className="px-3 py-2.5">Thời lượng / Tuổi</th>
                  <th className="px-3 py-2.5">Trạng thái</th>
                  <th className="px-3 py-2.5">Suất OPEN</th>
                  <th className="px-3 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2.5">
                      <p className="font-bold">{m.name} {m.isFeatured && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">Nổi bật</span>}</p>
                      <p className="font-mono text-[11px] text-neutral-500">{m.slug}</p>
                    </td>
                    <td className="px-3 py-2.5">{m.duration} phút · {m.age}</td>
                    <td className="px-3 py-2.5 font-semibold">{STATUS_LABEL[m.status] || m.status}</td>
                    <td className="px-3 py-2.5 font-bold text-[#034EA2]">{m.openShowtimesCount}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" onClick={() => { setEditing(m); setModalOpen(true); }} className="rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">Sửa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}

      <AdminMovieFormModal open={modalOpen} movie={editing} onClose={() => setModalOpen(false)} />
    </div>
  );
}
