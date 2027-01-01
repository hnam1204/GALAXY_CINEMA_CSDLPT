import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminComboCategory, AdminComboRecord } from '../api/adminCatalogApi';
import { useAdminCombosList, useCreateComboMutation, useUpdateComboMutation } from '../model/useAdminCatalogQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TEXTAREA_CLS,
  AdminField, AdminImageField, AdminModalFrame, AdminStatusBadge, formatCurrencyVN, formatNumberVN,
} from './kit';

const CAT_LABELS: Record<AdminComboCategory, string> = {
  COMBO: 'Combo', POPCORN: 'Bắp rang', DRINK: 'Nước uống', SNACK: 'Snack',
};
const CAT_KEYS: ('ALL' | AdminComboCategory)[] = ['ALL', 'COMBO', 'POPCORN', 'DRINK', 'SNACK'];

export function AdminComboPanel() {
  const { data: combos = [], isLoading } = useAdminCombosList(true);
  const createMut = useCreateComboMutation();
  const updateMut = useUpdateComboMutation();
  const [catFilter, setCatFilter] = useState<'ALL' | AdminComboCategory>('ALL');
  const [editing, setEditing] = useState<AdminComboRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('89000');
  const [category, setCategory] = useState<AdminComboCategory>('COMBO');
  const [sortOrder, setSortOrder] = useState('0');
  const [imageUrl, setImageUrl] = useState('/fallback-banner.svg');

  const visible = combos.filter((c) => catFilter === 'ALL' || c.category === catFilter);

  const openModal = (c: AdminComboRecord | null) => {
    setEditing(c);
    setName(c?.name ?? '');
    setDescription(c?.description ?? '');
    setPrice(String(c?.price ?? 89000));
    setCategory(c?.category ?? 'COMBO');
    setSortOrder(String(c?.sortOrder ?? 0));
    setImageUrl(c?.imageUrl || '/fallback-banner.svg');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(), description: description.trim(), price: Number(price) || 89000,
      category, sortOrder: Number(sortOrder) || 0, imageUrl: imageUrl.trim() || '/fallback-banner.svg',
    };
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

  const busy = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CAT_KEYS.map((k) => (
            <button key={k} type="button" onClick={() => setCatFilter(k)} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${catFilter === k ? 'bg-[#034EA2] text-white' : 'adm-surface border'}`}>
              {k === 'ALL' ? `Tất cả (${formatNumberVN(combos.length)})` : CAT_LABELS[k]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => openModal(null)} className={ADM_BTN_PRIMARY}>
          <Plus className="h-3.5 w-3.5" /> Thêm combo
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {isLoading && <p className="adm-muted text-xs">Đang tải combo...</p>}
        {visible.map((c) => (
          <div key={c.id} className="adm-surface flex items-center justify-between gap-3 rounded-lg border p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <SafeImage src={c.imageUrl || '/fallback-poster.svg'} alt={c.name} kind="poster" className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-xs" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-bold">{c.name}</p>
                  <AdminStatusBadge label={CAT_LABELS[c.category] ?? c.category} tone="blue" dot={false} />
                  <span className="adm-muted font-mono text-[10px]">#{c.sortOrder}</span>
                </div>
                <p className="adm-muted truncate text-xs">{c.description || 'Combo bắp nước rạp chiếu phim'}</p>
                <p className="mt-1 text-xs font-extrabold tabular-nums text-[#F58020]">{formatCurrencyVN(c.price)}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => openModal(c)} aria-label={`Sửa ${c.name}`} className={`${ADM_BTN_OUTLINE} p-1.5`}><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => toggleActive(c)} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${c.isActive ? 'adm-badge-emerald' : 'adm-badge-neutral'}`}>
                {c.isActive ? 'Đang bán' : 'Tạm ẩn'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <AdminModalFrame
        open={modalOpen} onClose={() => setModalOpen(false)} size="md" isBusy={busy}
        title={editing ? 'Cập nhật combo' : 'Thêm combo bắp nước'}
        subtitle="Thiết lập danh mục, thứ tự hiển thị, giá bán và ảnh sản phẩm."
        footer={<><button type="button" onClick={() => setModalOpen(false)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-combo-form" disabled={busy} className={ADM_BTN_NAVY}>{editing ? 'Lưu' : 'Tạo combo'}</button></>}
      >
        <form id="admin-combo-form" onSubmit={handleSave} className="space-y-3.5">
          <AdminField label="Tên combo" htmlFor="cb-name" required>
            <input id="cb-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Tên combo (VD: iCombo 2 Big)" className={ADM_INPUT_CLS} />
          </AdminField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AdminField label="Danh mục" htmlFor="cb-cat" required>
              <select id="cb-cat" value={category} onChange={(e) => setCategory(e.target.value as AdminComboCategory)} className={ADM_SELECT_CLS}>
                {(Object.keys(CAT_LABELS) as AdminComboCategory[]).map((k) => <option key={k} value={k}>{CAT_LABELS[k]}</option>)}
              </select>
            </AdminField>
            <AdminField label="Giá bán (VNĐ)" htmlFor="cb-price" required>
              <input id="cb-price" type="number" min={1000} step={1000} value={price} onChange={(e) => setPrice(e.target.value)} required className={ADM_INPUT_CLS} />
            </AdminField>
            <AdminField label="Thứ tự hiển thị" htmlFor="cb-sort" required>
              <input id="cb-sort" type="number" min={0} max={9999} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} required className={ADM_INPUT_CLS} />
            </AdminField>
          </div>
          <AdminField label="Mô tả chi tiết" htmlFor="cb-desc">
            <textarea id="cb-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="1 Bắp lớn + 2 Nước ngọt..." className={ADM_TEXTAREA_CLS} />
          </AdminField>
          <AdminImageField label="Ảnh sản phẩm" variant="square" value={imageUrl} onChange={setImageUrl} />
        </form>
      </AdminModalFrame>
    </div>
  );
}
