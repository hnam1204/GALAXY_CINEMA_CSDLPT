import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Modal } from '@/shared/ui/Modal';
import type { AdminPromotionRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminPromotionsList,
  useCreatePromotionMutation,
  useUpdatePromotionMutation,
} from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';

function toSlug(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
}

export function AdminCmsPromotionsTab() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const { data, isLoading } = useAdminPromotionsList({ page, q: q.trim() || undefined });
  const createMut = useCreatePromotionMutation();
  const updateMut = useUpdatePromotionMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPromotionRecord | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [imageUrl, setImageUrl] = useState('/fallback-banner.svg');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const openModal = (p: AdminPromotionRecord | null) => {
    setEditing(p);
    setTitle(p?.title ?? ''); setSlug(p?.slug ?? '');
    setImageUrl(p?.imageUrl ?? '/fallback-banner.svg');
    setSummary(p?.summary ?? ''); setContent(p?.content ?? '');
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, payload: { title: title.trim(), imageUrl: imageUrl.trim(), summary: summary.trim(), content } });
      } else {
        await createMut.mutateAsync({ slug: slug.trim(), title: title.trim(), imageUrl: imageUrl.trim(), summary: summary.trim(), content, isActive: true });
      }
      useFeedbackStore.getState().pushToast({ tone: 'success', message: editing ? 'Đã cập nhật khuyến mãi.' : 'Đã tạo khuyến mãi mới.' });
      setOpen(false);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm khuyến mãi..." className="w-64 rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
        <button type="button" onClick={() => openModal(null)} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-2 text-xs font-bold text-white">
          <Plus className="h-3.5 w-3.5" /> Thêm khuyến mãi
        </button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs text-[#333333]">
          <thead className="border-b bg-neutral-50 text-[11px] uppercase text-neutral-500">
            <tr><th className="px-3 py-2.5">Tiêu đề / Slug</th><th className="px-3 py-2.5">Trạng thái</th><th className="px-3 py-2.5 text-right">Thao tác</th></tr>
          </thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={3} className="px-3 py-6 text-center text-neutral-400">Đang tải...</td></tr>}
            {(data?.items ?? []).map((p) => (
              <tr key={p.id} className="hover:bg-neutral-50">
                <td className="px-3 py-2.5"><p className="font-bold">{p.title}</p><p className="text-[11px] text-neutral-500">/{p.slug}</p></td>
                <td className="px-3 py-2.5">
                  <button type="button" onClick={() => updateMut.mutate({ id: p.id, payload: { isActive: !p.isActive } })} className={`rounded px-2.5 py-1 text-[11px] font-bold ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                    {p.isActive ? 'Đang hiện' : 'Tạm ẩn'}
                  </button>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => openModal(p)} aria-label={`Sửa ${p.title}`} className="rounded border p-1.5"><Pencil className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa Khuyến Mãi' : 'Thêm Khuyến Mãi Mới'} maxWidthClass="max-w-lg" isBusy={createMut.isPending || updateMut.isPending}>
        <form onSubmit={handleSave} className="space-y-3 p-4 text-xs text-[#333333]">
          <input required value={title} onChange={(e) => { setTitle(e.target.value); if (!editing) setSlug(toSlug(e.target.value)); }} placeholder="Tiêu đề khuyến mãi" className="w-full rounded border px-2.5 py-2" />
          <input required disabled={Boolean(editing)} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="slug-khuyen-mai" className="w-full rounded border px-2.5 py-2 disabled:bg-neutral-100" />
          <input required value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL ảnh (/fallback-banner.svg)" className="w-full rounded border px-2.5 py-2" />
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Tóm tắt ngắn" className="w-full rounded border px-2.5 py-2" />
          <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nội dung chi tiết" className="w-full rounded border px-2.5 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded border px-3 py-1.5 font-bold">Hủy</button>
            <button type="submit" className="rounded bg-[#034EA2] px-4 py-1.5 font-bold text-white">{editing ? 'Lưu' : 'Tạo khuyến mãi'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
