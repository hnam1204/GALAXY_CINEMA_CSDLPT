import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { formatCurrency } from '@/shared/lib/format';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminComboRecord } from '../api/adminCatalogApi';
import { useAdminCombosList, useCreateComboMutation, useUpdateComboMutation } from '../model/useAdminCatalogQueries';

export function AdminComboPanel() {
  const { data: combos = [], isLoading } = useAdminCombosList(true);
  const createMut = useCreateComboMutation();
  const updateMut = useUpdateComboMutation();
  const [editing, setEditing] = useState<AdminComboRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('89000');
  const [imageUrl, setImageUrl] = useState('/fallback-banner.svg');

  const openModal = (c: AdminComboRecord | null) => {
    setEditing(c);
    setName(c?.name ?? '');
    setDescription(c?.description ?? '');
    setPrice(String(c?.price ?? 89000));
    setImageUrl(c?.imageUrl || '/fallback-banner.svg');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: name.trim(), description: description.trim(), price: Number(price) || 89000, imageUrl: imageUrl.trim() || '/fallback-banner.svg' };
    try {
      if (editing) await updateMut.mutateAsync({ id: editing.id, payload });
      else await createMut.mutateAsync(payload);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: editing ? 'Đã cập nhật combo.' : 'Đã tạo combo mới.' });
      setModalOpen(false);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  const toggleActive = async (c: AdminComboRecord) => {
    try {
      await updateMut.mutateAsync({ id: c.id, payload: { isActive: !c.isActive } });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: c.isActive ? `Đã tạm ẩn ${c.name}.` : `Đã mở bán ${c.name}.` });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-500">Tổng số: <strong>{combos.length}</strong> combo bắp nước</p>
        <button type="button" onClick={() => openModal(null)} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-2 text-xs font-bold text-white">
          <Plus className="h-3.5 w-3.5" /> Thêm combo
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {isLoading && <p className="text-xs text-neutral-400">Đang tải combo...</p>}
        {combos.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#333333]">{c.name}</p>
              <p className="truncate text-xs text-neutral-500">{c.description}</p>
              <p className="mt-1 text-xs font-extrabold text-[#F58020]">{formatCurrency(c.price)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => openModal(c)} aria-label={`Sửa ${c.name}`} className="rounded border p-1.5 text-neutral-600 hover:bg-neutral-50">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toggleActive(c)}
                className={`rounded px-2.5 py-1 text-xs font-bold ${c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}
              >
                {c.isActive ? 'Đang bán' : 'Tạm ẩn'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Cập nhật combo' : 'Thêm combo bắp nước'} isBusy={createMut.isPending || updateMut.isPending}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Tên combo (VD: iCombo 2 Big)" className="w-full rounded border px-2.5 py-2" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Mô tả chi tiết" className="w-full rounded border px-2.5 py-2" />
          <input type="number" min={1000} step={1000} value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="Giá bán (VNĐ)" className="w-full rounded border px-2.5 py-2" />
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL ảnh combo" className="w-full rounded border px-2.5 py-2" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded border px-3 py-1.5 font-bold">Hủy</button>
            <button type="submit" disabled={createMut.isPending || updateMut.isPending} className="rounded bg-[#034EA2] px-4 py-1.5 font-bold text-white">
              {editing ? 'Lưu' : 'Tạo combo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
