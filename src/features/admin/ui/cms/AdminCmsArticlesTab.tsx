import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Modal } from '@/shared/ui/Modal';
import type { AdminArticleRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminArticlesList,
  useCreateArticleMutation,
  useUpdateArticleMutation,
} from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';

function toSlug(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
}

export function AdminCmsArticlesTab() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<'ALL' | 'reviews' | 'blog'>('ALL');
  const [q, setQ] = useState('');
  const { data, isLoading } = useAdminArticlesList({ page, category, q: q.trim() || undefined });
  const createMut = useCreateArticleMutation();
  const updateMut = useUpdateArticleMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArticleRecord | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [artCat, setArtCat] = useState<'reviews' | 'blog'>('reviews');
  const [thumbnailUrl, setThumbnailUrl] = useState('/fallback-banner.svg');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const openModal = (a: AdminArticleRecord | null) => {
    setEditing(a);
    setTitle(a?.title ?? ''); setSlug(a?.slug ?? '');
    setArtCat(a?.category ?? 'reviews');
    setThumbnailUrl(a?.thumbnailUrl ?? '/fallback-banner.svg');
    setSummary(a?.summary ?? ''); setContent(a?.content ?? '');
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, payload: { category: artCat, title: title.trim(), thumbnailUrl: thumbnailUrl.trim(), summary: summary.trim(), content } });
      } else {
        await createMut.mutateAsync({ slug: slug.trim(), category: artCat, title: title.trim(), thumbnailUrl: thumbnailUrl.trim(), summary: summary.trim(), content, isActive: true });
      }
      useFeedbackStore.getState().pushToast({ tone: 'success', message: editing ? 'Đã cập nhật bài viết.' : 'Đã tạo bài viết mới.' });
      setOpen(false);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select value={category} onChange={(e) => { setCategory(e.target.value as 'ALL' | 'reviews' | 'blog'); setPage(1); }} aria-label="Lọc chuyên mục" className="rounded border border-neutral-300 bg-white px-2.5 py-2 text-xs text-[#333333]">
            <option value="ALL">Tất cả chuyên mục</option>
            <option value="reviews">Bình luận phim</option>
            <option value="blog">Blog điện ảnh</option>
          </select>
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm bài viết..." className="w-56 rounded border border-neutral-300 bg-white px-3 py-2 text-xs text-[#333333]" />
        </div>
        <button type="button" onClick={() => openModal(null)} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-2 text-xs font-bold text-white">
          <Plus className="h-3.5 w-3.5" /> Thêm bài viết
        </button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs text-[#333333]">
          <thead className="border-b bg-neutral-50 text-[11px] uppercase text-neutral-500">
            <tr><th className="px-3 py-2.5">Bài viết</th><th className="px-3 py-2.5">Chuyên mục</th><th className="px-3 py-2.5">Trạng thái</th><th className="px-3 py-2.5 text-right">Thao tác</th></tr>
          </thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={4} className="px-3 py-6 text-center text-neutral-400">Đang tải...</td></tr>}
            {(data?.items ?? []).map((a) => (
              <tr key={a.id} className="hover:bg-neutral-50">
                <td className="px-3 py-2.5"><p className="font-bold">{a.title}</p><p className="text-[11px] text-neutral-500">/{a.slug}</p></td>
                <td className="px-3 py-2.5 font-semibold">{a.category === 'reviews' ? 'Bình luận phim' : 'Blog điện ảnh'}</td>
                <td className="px-3 py-2.5">
                  <button type="button" onClick={() => updateMut.mutate({ id: a.id, payload: { isActive: !a.isActive } })} className={`rounded px-2.5 py-1 text-[11px] font-bold ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                    {a.isActive ? 'Đang hiện' : 'Tạm ẩn'}
                  </button>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => openModal(a)} aria-label={`Sửa ${a.title}`} className="rounded border p-1.5"><Pencil className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa Bài Viết' : 'Thêm Bài Viết Mới'} maxWidthClass="max-w-lg" isBusy={createMut.isPending || updateMut.isPending}>
        <form onSubmit={handleSave} className="space-y-3 p-4 text-xs text-[#333333]">
          <input required value={title} onChange={(e) => { setTitle(e.target.value); if (!editing) setSlug(toSlug(e.target.value)); }} placeholder="Tiêu đề bài viết" className="w-full rounded border px-2.5 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <input required disabled={Boolean(editing)} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="slug-bai-viet" className="rounded border px-2.5 py-2 disabled:bg-neutral-100" />
            <select value={artCat} onChange={(e) => setArtCat(e.target.value as 'reviews' | 'blog')} className="rounded border px-2.5 py-2">
              <option value="reviews">Bình luận phim</option>
              <option value="blog">Blog điện ảnh</option>
            </select>
          </div>
          <input required value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="URL ảnh (/fallback-banner.svg)" className="w-full rounded border px-2.5 py-2" />
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Tóm tắt ngắn" className="w-full rounded border px-2.5 py-2" />
          <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nội dung chi tiết" className="w-full rounded border px-2.5 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded border px-3 py-1.5 font-bold">Hủy</button>
            <button type="submit" className="rounded bg-[#034EA2] px-4 py-1.5 font-bold text-white">{editing ? 'Lưu' : 'Tạo bài viết'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
