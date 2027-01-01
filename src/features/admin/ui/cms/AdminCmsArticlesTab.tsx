import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminArticleRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminArticlesList,
  useCreateArticleMutation,
  useUpdateArticleMutation,
} from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TBODY_CLS, ADM_TEXTAREA_CLS, ADM_THEAD_CLS,
  AdminField, AdminImageField, AdminModalFrame, AdminStatusBadge, AdminTableShell,
} from '../kit';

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

  const busy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select value={category} onChange={(e) => { setCategory(e.target.value as 'ALL' | 'reviews' | 'blog'); setPage(1); }} aria-label="Lọc chuyên mục" className={`${ADM_SELECT_CLS} max-w-[180px]`}>
            <option value="ALL">Tất cả chuyên mục</option>
            <option value="reviews">Bình luận phim</option>
            <option value="blog">Blog điện ảnh</option>
          </select>
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm bài viết..." aria-label="Tìm bài viết" className={`${ADM_INPUT_CLS} max-w-xs`} />
        </div>
        <button type="button" onClick={() => openModal(null)} className={ADM_BTN_PRIMARY}>
          <Plus className="h-3.5 w-3.5" /> Thêm bài viết
        </button>
      </div>
      <AdminTableShell>
        <table className="w-full text-left text-xs">
          <thead className={ADM_THEAD_CLS}>
            <tr><th className="px-4 py-3">Bài viết</th><th className="px-4 py-3">Chuyên mục</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
          </thead>
          <tbody className={ADM_TBODY_CLS}>
            {isLoading && <tr><td colSpan={4} className="adm-muted px-4 py-6 text-center">Đang tải...</td></tr>}
            {(data?.items ?? []).map((a) => (
              <tr key={a.id} className="adm-row transition-colors">
                <td className="px-4 py-3"><p className="font-bold">{a.title}</p><p className="adm-muted font-mono text-[11px]">/{a.slug}</p></td>
                <td className="px-4 py-3"><AdminStatusBadge label={a.category === 'reviews' ? 'Bình luận phim' : 'Blog điện ảnh'} tone={a.category === 'reviews' ? 'blue' : 'purple'} dot={false} /></td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => updateMut.mutate({ id: a.id, payload: { isActive: !a.isActive } })} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${a.isActive ? 'adm-badge-emerald' : 'adm-badge-neutral'}`}>
                    {a.isActive ? 'Đang hiện' : 'Tạm ẩn'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openModal(a)} aria-label={`Sửa ${a.title}`} className={`${ADM_BTN_OUTLINE} p-1.5`}><Pencil className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AdminTableShell>
      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <AdminModalFrame
        open={open} onClose={() => setOpen(false)} size="md" isBusy={busy}
        title={editing ? 'Sửa Bài Viết' : 'Thêm Bài Viết Mới'}
        footer={<><button type="button" onClick={() => setOpen(false)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-article-form" disabled={busy} className={ADM_BTN_NAVY}>{editing ? 'Lưu' : 'Tạo bài viết'}</button></>}
      >
        <form id="admin-article-form" onSubmit={handleSave} className="space-y-4">
          <AdminField label="Tiêu đề bài viết" htmlFor="ar-title" required><input id="ar-title" required value={title} onChange={(e) => { setTitle(e.target.value); if (!editing) setSlug(toSlug(e.target.value)); }} placeholder="Tiêu đề bài viết" className={ADM_INPUT_CLS} /></AdminField>
          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Slug" htmlFor="ar-slug" required><input id="ar-slug" required disabled={Boolean(editing)} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="slug-bai-viet" className={ADM_INPUT_CLS} /></AdminField>
            <AdminField label="Chuyên mục" htmlFor="ar-cat" required>
              <select id="ar-cat" value={artCat} onChange={(e) => setArtCat(e.target.value as 'reviews' | 'blog')} className={ADM_SELECT_CLS}>
                <option value="reviews">Bình luận phim</option>
                <option value="blog">Blog điện ảnh</option>
              </select>
            </AdminField>
          </div>
          <AdminImageField label="Ảnh đại diện" variant="banner" required value={thumbnailUrl} onChange={setThumbnailUrl} />
          <AdminField label="Tóm tắt ngắn" htmlFor="ar-sum"><input id="ar-sum" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Tóm tắt ngắn" className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Nội dung chi tiết" htmlFor="ar-cnt"><textarea id="ar-cnt" rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nội dung chi tiết" className={ADM_TEXTAREA_CLS} /></AdminField>
        </form>
      </AdminModalFrame>
    </div>
  );
}
