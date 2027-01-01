import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminBannerRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminBannersList,
  useCreateBannerMutation,
  useDeleteBannerMutation,
  useUpdateBannerMutation,
} from '../../model/useAdminUsersCmsQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS,
  AdminField, AdminImageField, AdminModalFrame, formatNumberVN,
} from '../kit';

export function AdminCmsBannersTab() {
  const { data: banners = [], isLoading } = useAdminBannersList();
  const createMut = useCreateBannerMutation();
  const updateMut = useUpdateBannerMutation();
  const deleteMut = useDeleteBannerMutation();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBannerRecord | null>(null);
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('/fallback-banner.svg');
  const [linkUrl, setLinkUrl] = useState('/phim-dang-chieu');
  const [sortOrder, setSortOrder] = useState('0');

  const openModal = (b: AdminBannerRecord | null) => {
    setEditing(b);
    setTitle(b?.title ?? '');
    setImageUrl(b?.imageUrl ?? '/fallback-banner.svg');
    setLinkUrl(b?.linkUrl ?? '/phim-dang-chieu');
    setSortOrder(String(b?.sortOrder ?? banners.length));
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { title: title.trim(), imageUrl: imageUrl.trim(), linkUrl: linkUrl.trim(), sortOrder: Number(sortOrder) || 0, isActive: editing?.isActive ?? true };
    try {
      if (editing) await updateMut.mutateAsync({ id: editing.id, payload });
      else await createMut.mutateAsync(payload);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: editing ? 'Đã cập nhật banner.' : 'Đã thêm banner mới.' });
      setOpen(false);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  const stepOrder = async (b: AdminBannerRecord, delta: number) => {
    try { await updateMut.mutateAsync({ id: b.id, payload: { sortOrder: Math.max(0, b.sortOrder + delta) } }); }
    catch (err) { useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message }); }
  };

  const confirmDelete = (b: AdminBannerRecord) => {
    useFeedbackStore.getState().openDialog({
      tone: 'danger', title: 'Xóa Banner Hero', message: `Xóa vĩnh viễn banner "${b.title}" khỏi trang chủ?`,
      confirmLabel: 'Xóa banner', cancelLabel: 'Hủy',
      onConfirm: async () => {
        await deleteMut.mutateAsync(b.id);
        useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã xóa banner.' });
      },
    });
  };

  const busy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="adm-muted text-xs tabular-nums">Tổng số: <strong>{formatNumberVN(banners.length)}</strong> banner</p>
        <button type="button" onClick={() => openModal(null)} className={ADM_BTN_PRIMARY}>
          <Plus className="h-3.5 w-3.5" /> Thêm banner
        </button>
      </div>
      <div className="space-y-2.5">
        {isLoading && <p className="adm-muted text-xs">Đang tải banner...</p>}
        {banners.map((b) => (
          <div key={b.id} className="adm-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5">
            <div className="flex items-center gap-3">
              <SafeImage src={b.imageUrl} fallbackSrc="/fallback-banner.svg" alt={b.title} className="h-14 w-28 shrink-0 rounded-lg object-cover" />
              <div className="text-xs">
                <p className="font-bold">{b.title}</p>
                <p className="adm-muted text-[11px] tabular-nums">Thứ tự: #{b.sortOrder} · Link: {b.linkUrl || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => stepOrder(b, -1)} aria-label="Tăng thứ tự" className={`${ADM_BTN_OUTLINE} p-1.5`}><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => stepOrder(b, 1)} aria-label="Giảm thứ tự" className={`${ADM_BTN_OUTLINE} p-1.5`}><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => updateMut.mutate({ id: b.id, payload: { isActive: !b.isActive } })} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${b.isActive ? 'adm-badge-emerald' : 'adm-badge-neutral'}`}>
                {b.isActive ? 'Đang hiện' : 'Tạm ẩn'}
              </button>
              <button type="button" onClick={() => openModal(b)} aria-label="Sửa banner" className={`${ADM_BTN_OUTLINE} p-1.5`}><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => confirmDelete(b)} aria-label="Xóa banner" className="rounded-lg border border-red-500/30 p-1.5 text-red-500 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
      <AdminModalFrame
        open={open} onClose={() => setOpen(false)} size="md" isBusy={busy}
        title={editing ? 'Sửa Banner Hero' : 'Thêm Banner Hero'}
        footer={<><button type="button" onClick={() => setOpen(false)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-banner-form" disabled={busy} className={ADM_BTN_NAVY}>{editing ? 'Lưu' : 'Tạo banner'}</button></>}
      >
        <form id="admin-banner-form" onSubmit={handleSave} className="space-y-4">
          <AdminField label="Tiêu đề banner" htmlFor="bn-title" required><input id="bn-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề banner" className={ADM_INPUT_CLS} /></AdminField>
          <AdminImageField label="Ảnh Banner (16:9)" variant="banner" required value={imageUrl} onChange={setImageUrl} />
          <AdminField label="Liên kết đích" htmlFor="bn-link"><input id="bn-link" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="URL đích (/phim-dang-chieu)" className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Thứ tự hiển thị" htmlFor="bn-order"><input id="bn-order" type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={ADM_INPUT_CLS} /></AdminField>
        </form>
      </AdminModalFrame>
    </div>
  );
}
