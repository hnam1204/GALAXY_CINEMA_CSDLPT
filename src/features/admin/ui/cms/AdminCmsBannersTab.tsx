import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Modal } from '@/shared/ui/Modal';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminBannerRecord } from '../../api/adminUsersCmsApi';
import {
  useAdminBannersList,
  useCreateBannerMutation,
  useDeleteBannerMutation,
  useUpdateBannerMutation,
} from '../../model/useAdminUsersCmsQueries';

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
    try {
      await updateMut.mutateAsync({ id: b.id, payload: { sortOrder: Math.max(0, b.sortOrder + delta) } });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-500">Tổng số: <strong>{banners.length}</strong> banner</p>
        <button type="button" onClick={() => openModal(null)} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-2 text-xs font-bold text-white">
          <Plus className="h-3.5 w-3.5" /> Thêm banner
        </button>
      </div>
      <div className="space-y-2">
        {isLoading && <p className="text-xs text-neutral-400">Đang tải banner...</p>}
        {banners.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-[#333333]">
            <div className="flex items-center gap-3">
              <SafeImage src={b.imageUrl} fallbackSrc="/fallback-banner.svg" alt={b.title} className="h-14 w-28 rounded object-cover" />
              <div className="text-xs">
                <p className="font-bold">{b.title}</p>
                <p className="text-[11px] text-neutral-500">Thứ tự: #{b.sortOrder} • Link: {b.linkUrl || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => stepOrder(b, -1)} aria-label="Tăng thứ tự" className="rounded border p-1.5"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => stepOrder(b, 1)} aria-label="Giảm thứ tự" className="rounded border p-1.5"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => updateMut.mutate({ id: b.id, payload: { isActive: !b.isActive } })} className={`rounded px-2.5 py-1 text-xs font-bold ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                {b.isActive ? 'Đang hiện' : 'Tạm ẩn'}
              </button>
              <button type="button" onClick={() => openModal(b)} aria-label="Sửa banner" className="rounded border p-1.5"><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => confirmDelete(b)} aria-label="Xóa banner" className="rounded border border-red-200 p-1.5 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa Banner Hero' : 'Thêm Banner Hero'} isBusy={createMut.isPending || updateMut.isPending}>
        <form onSubmit={handleSave} className="space-y-3 p-4 text-xs text-[#333333]">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề banner" className="w-full rounded border px-2.5 py-2" />
          <input required value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL ảnh (https:// hoặc /...)" className="w-full rounded border px-2.5 py-2" />
          <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="URL đích (/phim-dang-chieu)" className="w-full rounded border px-2.5 py-2" />
          <input type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} placeholder="Thứ tự hiển thị" className="w-full rounded border px-2.5 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded border px-3 py-1.5 font-bold">Hủy</button>
            <button type="submit" className="rounded bg-[#034EA2] px-4 py-1.5 font-bold text-white">{editing ? 'Lưu' : 'Tạo banner'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
