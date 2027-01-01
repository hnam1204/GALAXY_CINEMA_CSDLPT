import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminPromotionRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminPromotionsList,
  useCreatePromotionMutation,
  useUpdatePromotionMutation,
} from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_TBODY_CLS, ADM_TEXTAREA_CLS, ADM_THEAD_CLS,
  AdminField, AdminImageField, AdminModalFrame, AdminTableShell,
} from '../kit';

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

  const busy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm khuyến mãi..." aria-label="Tìm khuyến mãi" className={`${ADM_INPUT_CLS} max-w-xs`} />
        <button type="button" onClick={() => openModal(null)} className={ADM_BTN_PRIMARY}>
          <Plus className="h-3.5 w-3.5" /> Thêm khuyến mãi
        </button>
      </div>
      <AdminTableShell>
        <table className="w-full text-left text-xs">
          <thead className={ADM_THEAD_CLS}>
            <tr><th className="px-4 py-3">Tiêu đề / Slug</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
          </thead>
          <tbody className={ADM_TBODY_CLS}>
            {isLoading && <tr><td colSpan={3} className="adm-muted px-4 py-6 text-center">Đang tải...</td></tr>}
            {(data?.items ?? []).map((p) => (
              <tr key={p.id} className="adm-row transition-colors">
                <td className="px-4 py-3"><p className="font-bold">{p.title}</p><p className="adm-muted font-mono text-[11px]">/{p.slug}</p></td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => updateMut.mutate({ id: p.id, payload: { isActive: !p.isActive } })} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${p.isActive ? 'adm-badge-emerald' : 'adm-badge-neutral'}`}>
                    {p.isActive ? 'Đang hiện' : 'Tạm ẩn'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openModal(p)} aria-label={`Sửa ${p.title}`} className={`${ADM_BTN_OUTLINE} p-1.5`}><Pencil className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AdminTableShell>
      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <AdminModalFrame
        open={open} onClose={() => setOpen(false)} size="md" isBusy={busy}
        title={editing ? 'Sửa Khuyến Mãi' : 'Thêm Khuyến Mãi Mới'}
        footer={<><button type="button" onClick={() => setOpen(false)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-promo-form" disabled={busy} className={ADM_BTN_NAVY}>{editing ? 'Lưu' : 'Tạo khuyến mãi'}</button></>}
      >
        <form id="admin-promo-form" onSubmit={handleSave} className="space-y-4">
          <AdminField label="Tiêu đề khuyến mãi" htmlFor="pr-title" required><input id="pr-title" required value={title} onChange={(e) => { setTitle(e.target.value); if (!editing) setSlug(toSlug(e.target.value)); }} placeholder="Tiêu đề khuyến mãi" className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Slug" htmlFor="pr-slug" required><input id="pr-slug" required disabled={Boolean(editing)} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="slug-khuyen-mai" className={ADM_INPUT_CLS} /></AdminField>
          <AdminImageField label="Ảnh bìa khuyến mãi" variant="banner" required value={imageUrl} onChange={setImageUrl} />
          <AdminField label="Tóm tắt ngắn" htmlFor="pr-sum"><input id="pr-sum" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Tóm tắt ngắn" className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Nội dung chi tiết" htmlFor="pr-cnt"><textarea id="pr-cnt" rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nội dung chi tiết" className={ADM_TEXTAREA_CLS} /></AdminField>
        </form>
      </AdminModalFrame>
    </div>
  );
}
