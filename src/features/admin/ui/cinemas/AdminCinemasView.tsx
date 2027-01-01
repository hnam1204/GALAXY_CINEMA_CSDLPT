import { useState } from 'react';
import { Plus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { AdminCinemaRecord } from '../../api/adminCatalogApi';
import { useAdminCinemasList, useCreateCinemaMutation, useUpdateCinemaMutation } from '../../model/useAdminCatalogQueries';
import { AdminCinemaRoomsPanel } from './AdminCinemaRoomsPanel';

const EMPTY_FORM = { slug: '', name: '', region: 'TP.HCM', address: '', lat: '', lng: '', isActive: true };

export function AdminCinemasView() {
  const { data: cinemas = [], isLoading, isError, error, refetch } = useAdminCinemasList();
  const createCinema = useCreateCinemaMutation();
  const updateCinema = useUpdateCinemaMutation();
  const [selected, setSelected] = useState<AdminCinemaRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCinemaRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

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
  const activeCinema = selected ? cinemas.find((c) => c.id === selected.id) ?? selected : cinemas[0] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="QUẢN LÝ CỤM RẠP & PHÒNG CHIẾU" as="h1" />
        <Button size="sm" onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Thêm rạp mới</Button>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-7">
          {cinemas.map((c) => (
            <div key={c.id} className={`flex items-center justify-between gap-3 rounded-lg border bg-white p-3.5 text-xs text-[#333333] ${activeCinema?.id === c.id ? 'border-[#F58020]' : 'border-neutral-200'}`}>
              <button type="button" onClick={() => setSelected(c)} className="flex-1 text-left">
                <p className="font-bold">{c.name} <span className="ml-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px]">{c.region}</span></p>
                <p className="text-[11px] text-neutral-500">{c.address}</p>
                <p className="mt-1 text-[11px] text-[#034EA2]">{c.roomsCount} phòng · {c.openShowtimesCount} suất OPEN · {c.isActive ? 'Đang hoạt động' : 'Tạm đóng'}</p>
              </button>
              <button type="button" onClick={() => openEdit(c)} className="shrink-0 rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">Sửa</button>
            </div>
          ))}
        </div>
        <div className="lg:col-span-5"><AdminCinemaRoomsPanel cinema={activeCinema} /></div>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Sửa rạp: ${editing.name}` : 'Thêm Cụm Rạp Mới'}>
        <form onSubmit={saveForm} className="space-y-3 p-5 text-xs text-[#333333]">
          {!editing && <label className="block space-y-1 font-semibold">Slug rạp (a-z, 0-9, -)<input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} placeholder="vd: galaxy-thu-duc" className="w-full rounded border border-neutral-300 px-3 py-2" /></label>}
          <label className="block space-y-1 font-semibold">Tên rạp<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="block space-y-1 font-semibold">Khu vực<input required value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="block space-y-1 font-semibold">Địa chỉ đầy đủ<input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 font-semibold">Vĩ độ (lat)<input type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
            <label className="space-y-1 font-semibold">Kinh độ (lng)<input type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          </div>
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-[#F58020]" /> Đang hoạt động</label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit" size="sm" disabled={createCinema.isPending || updateCinema.isPending}>{editing ? 'Lưu thay đổi' : 'Tạo cụm rạp'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
