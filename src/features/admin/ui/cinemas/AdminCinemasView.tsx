import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import type { AdminCinemaRecord } from '../../api/adminCatalogApi';
import { useAdminCinemasList, useCreateCinemaMutation, useUpdateCinemaMutation } from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, AdminEmptyState,
  AdminField, AdminModalFrame, AdminPageHeader, AdminStatusBadge, formatNumberVN,
} from '../kit';
import { AdminCinemaRoomsPanel } from './AdminCinemaRoomsPanel';

const EMPTY_FORM = { slug: '', name: '', region: 'TP.HCM', address: '', lat: '', lng: '', isActive: true };

export function AdminCinemasView() {
  const { data: cinemas = [], isLoading, isError, error, refetch } = useAdminCinemasList();
  const createCinema = useCreateCinemaMutation();
  const updateCinema = useUpdateCinemaMutation();
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<AdminCinemaRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCinemaRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const regions = useMemo(() => ['ALL', ...Array.from(new Set(cinemas.map((c) => c.region).filter(Boolean)))], [cinemas]);
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return cinemas.filter((c) =>
      (regionFilter === 'ALL' || c.region === regionFilter) &&
      (!kw || c.name.toLowerCase().includes(kw) || c.address.toLowerCase().includes(kw)),
    );
  }, [cinemas, regionFilter, q]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (c: AdminCinemaRecord) => {
    setEditing(c);
    setForm({ slug: c.slug, name: c.name, region: c.region, address: c.address, lat: c.lat != null ? String(c.lat) : '', lng: c.lng != null ? String(c.lng) : '', isActive: c.isActive });
    setModalOpen(true);
  };

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = {
      name: form.name.trim(), region: form.region.trim(), address: form.address.trim(),
      lat: form.lat.trim() ? Number(form.lat) : null, lng: form.lng.trim() ? Number(form.lng) : null, isActive: form.isActive,
    };
    try {
      if (editing) await updateCinema.mutateAsync({ id: editing.id, payload: base });
      else await createCinema.mutateAsync({ ...base, slug: form.slug.trim().toLowerCase() });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: editing ? 'Đã cập nhật cụm rạp.' : 'Đã thêm cụm rạp mới.' });
      setModalOpen(false);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />;
  const activeCinema = selected ? filtered.find((c) => c.id === selected.id) ?? cinemas.find((c) => c.id === selected.id) ?? null : filtered[0] ?? null;
  const busy = createCinema.isPending || updateCinema.isPending;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Quản Lý Cụm Rạp & Phòng Chiếu"
        description="Danh sách cụm rạp theo khu vực, tọa độ bản đồ & cấu hình phòng chiếu."
        badge={`${formatNumberVN(cinemas.length)} cụm rạp`}
        actions={<button type="button" onClick={openCreate} className={ADM_BTN_PRIMARY}><Plus className="h-4 w-4" /> Thêm rạp mới</button>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {regions.map((r) => (
            <button key={r} type="button" onClick={() => setRegionFilter(r)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${regionFilter === r ? 'bg-[#034EA2] text-white' : 'adm-surface border'}`}>
              {r === 'ALL' ? `Tất cả (${formatNumberVN(cinemas.length)})` : r}
            </button>
          ))}
        </div>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên rạp hoặc địa chỉ..." aria-label="Tìm cụm rạp" className={`${ADM_INPUT_CLS} max-w-xs`} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-7">
          {filtered.length === 0 ? <AdminEmptyState message="Không có cụm rạp nào khớp bộ lọc." /> : filtered.map((c) => {
            const isSelected = activeCinema?.id === c.id;
            return (
              <div key={c.id} className={`adm-surface flex items-center justify-between gap-3 rounded-xl border p-4 text-xs transition-colors ${isSelected ? 'border-[#034EA2] ring-1 ring-[#034EA2]/30' : ''}`}>
                <button type="button" onClick={() => setSelected(c)} className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-extrabold">{c.name}</p>
                    <AdminStatusBadge label={c.region} tone="blue" dot={false} />
                    <AdminStatusBadge label={c.isActive ? 'Đang hoạt động' : 'Tạm đóng'} tone={c.isActive ? 'emerald' : 'neutral'} />
                  </div>
                  <p className="adm-muted mt-1 text-[11px]">{c.address}</p>
                  <p className="mt-1.5 text-[11px] font-bold tabular-nums text-[#034EA2]">
                    {formatNumberVN(c.roomsCount)} phòng · {formatNumberVN(c.openShowtimesCount)} suất mở bán
                  </p>
                </button>
                <button type="button" onClick={() => openEdit(c)} className="shrink-0 rounded-lg border border-[#034EA2] px-3 py-1.5 text-[11px] font-bold text-[#034EA2] transition-colors hover:bg-[#034EA2]/10">Sửa</button>
              </div>
            );
          })}
        </div>
        <div className="lg:col-span-5"><AdminCinemaRoomsPanel cinema={activeCinema} /></div>
      </div>

      <AdminModalFrame
        open={modalOpen} onClose={() => setModalOpen(false)} isBusy={busy}
        title={editing ? `Sửa rạp: ${editing.name}` : 'Thêm Cụm Rạp Mới'}
        footer={<><button type="button" onClick={() => setModalOpen(false)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-cinema-form" disabled={busy} className={ADM_BTN_PRIMARY}>{editing ? 'Lưu thay đổi' : 'Tạo cụm rạp'}</button></>}
      >
        <form id="admin-cinema-form" onSubmit={saveForm} className="space-y-4">
          {!editing && <AdminField label="Slug rạp (a-z, 0-9, -)" htmlFor="cn-slug" required><input id="cn-slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} placeholder="vd: galaxy-thu-duc" className={ADM_INPUT_CLS} /></AdminField>}
          <AdminField label="Tên cụm rạp" htmlFor="cn-name" required><input id="cn-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Khu vực" htmlFor="cn-region" required><input id="cn-region" required value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Địa chỉ đầy đủ" htmlFor="cn-addr" required><input id="cn-addr" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Vĩ độ (lat)" htmlFor="cn-lat"><input id="cn-lat" type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
            <AdminField label="Kinh độ (lng)" htmlFor="cn-lng"><input id="cn-lng" type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          </div>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-[#F58020]" /> Đang hoạt động</label>
        </form>
      </AdminModalFrame>
    </div>
  );
}
