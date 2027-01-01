import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, Star } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminMovieRecord } from '../../api/adminCatalogApi';
import { useAdminMoviesPaged, useUpdateMovieMutation } from '../../model/useAdminCatalogQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS,
  AdminEmptyState, AdminPageHeader, AdminStatusBadge, AdminTableShell,
  AgeRatingBadge, MovieStatusBadge, formatNumberVN,
} from '../kit';
import { AdminMovieFormModal } from './AdminMovieFormModal';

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
  const updateMovie = useUpdateMovieMutation();

  const toggleFeatured = async (m: AdminMovieRecord) => {
    try {
      await updateMovie.mutateAsync({ id: m.id, payload: { isFeatured: !m.isFeatured } });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: m.isFeatured ? `Đã bỏ nổi bật "${m.name}".` : `Đã bật nổi bật ★ "${m.name}".` });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  const chips = [
    { id: 'ALL', label: `Tất cả (${formatNumberVN(data?.statusCounts?.ALL ?? 0)})` },
    { id: 'showing', label: `Đang chiếu (${formatNumberVN(data?.statusCounts?.showing ?? 0)})` },
    { id: 'comingSoon', label: `Sắp chiếu (${formatNumberVN(data?.statusCounts?.comingSoon ?? 0)})` },
    { id: 'ended', label: `Ngừng chiếu (${formatNumberVN(data?.statusCounts?.ended ?? 0)})` },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Quản Lý Phim"
        description="Danh mục phim chiếu rạp, phân loại độ tuổi, ảnh poster & trạng thái mở bán."
        badge={data ? `${formatNumberVN(data.total)} phim` : undefined}
        actions={
          <button type="button" onClick={() => { setEditing(null); setModalOpen(true); }} className={ADM_BTN_PRIMARY}>
            <Plus className="h-4 w-4" /> Thêm phim mới
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button key={c.id} type="button" onClick={() => { setStatus(c.id); setOnlyFeatured(false); setPage(1); }} className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${!onlyFeatured && status === c.id ? 'bg-[#F58020] text-white' : 'adm-surface border'}`}>{c.label}</button>
          ))}
          <button type="button" onClick={() => { setOnlyFeatured((v) => !v); setPage(1); }} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${onlyFeatured ? 'bg-[#034EA2] text-white' : 'adm-surface border'}`}>
            <Star className="h-3 w-3" /> Nổi bật ({formatNumberVN(data?.statusCounts?.featured ?? 0)})
          </button>
        </div>
        <input type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm theo tên phim hoặc slug..." aria-label="Tìm theo tên phim hoặc slug" className={`${ADM_INPUT_CLS} max-w-xs`} />
      </div>

      {isLoading ? <QueryLoadingState /> : isError ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <AdminEmptyState message="Không có phim nào khớp bộ lọc." />
      ) : (
        <>
          <AdminTableShell>
            <table className="w-full text-left text-xs">
              <thead className={ADM_THEAD_CLS}>
                <tr>
                  <th className="px-4 py-3">Phim</th>
                  <th className="px-4 py-3">Thời lượng &amp; Độ tuổi</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Suất mở bán</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className={ADM_TBODY_CLS}>
                {data.items.map((m) => (
                  <tr key={m.id} className="adm-row transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={m.imagePortrait}
                          alt={m.name}
                          kind="poster"
                          className="h-14 w-10 shrink-0 rounded-md object-cover shadow-xs"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold">{m.name}</p>
                            {m.isFeatured && <AdminStatusBadge label="Nổi bật" tone="amber" dot={false} />}
                            {m.isImax && <AdminStatusBadge label="IMAX" tone="blue" dot={false} />}
                          </div>
                          <p className="adm-muted mt-0.5 text-[11px]">
                            <span className="font-mono">{m.slug}</span>
                            {m.categories?.length > 0 ? ` · ${m.categories.slice(0, 2).join(', ')}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-semibold">{formatNumberVN(m.duration)} phút</span>
                        <AgeRatingBadge age={m.age} />
                      </div>
                    </td>
                    <td className="px-4 py-3"><MovieStatusBadge status={m.status} /></td>
                    <td className="px-4 py-3 font-extrabold tabular-nums text-[#034EA2]">{formatNumberVN(m.openShowtimesCount)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" disabled={updateMovie.isPending} onClick={() => void toggleFeatured(m)} aria-label={m.isFeatured ? `Bỏ nổi bật ${m.name}` : `Bật nổi bật ${m.name}`} title="Bật/tắt nổi bật" className={`rounded-lg border p-1.5 transition-colors ${m.isFeatured ? 'border-amber-500/40 bg-amber-500/15 text-amber-500' : 'adm-surface adm-muted hover:text-amber-500'}`}>
                          <Star className={`h-3.5 w-3.5 ${m.isFeatured ? 'fill-current' : ''}`} />
                        </button>
                        <Link to={`/admin/showtimes?movieId=${encodeURIComponent(m.id)}`} className={`${ADM_BTN_OUTLINE} px-2.5 py-1 text-[11px]`}>
                          <CalendarDays className="h-3.5 w-3.5" /> Lịch chiếu
                        </Link>
                        <button type="button" onClick={() => { setEditing(m); setModalOpen(true); }} className="rounded-lg border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] transition-colors hover:bg-[#034EA2]/10">Sửa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableShell>
          <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      )}

      <AdminMovieFormModal open={modalOpen} movie={editing} onClose={() => setModalOpen(false)} />
    </div>
  );
}
