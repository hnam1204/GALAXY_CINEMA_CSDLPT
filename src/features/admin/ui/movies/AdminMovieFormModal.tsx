import { useEffect, useState } from 'react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import type { AdminMovieRecord } from '../../api/adminCatalogApi';
import { useCreateMovieMutation, useUpdateMovieMutation } from '../../model/useAdminCatalogQueries';

interface Props {
  open: boolean;
  movie: AdminMovieRecord | null;
  onClose: () => void;
}

const DEFAULT_IMG = 'https://cdn.galaxycine.vn/media/2025/12/1/david-500_1764579134069.jpg';

export function AdminMovieFormModal({ open, movie, onClose }: Props) {
  const createMut = useCreateMovieMutation();
  const updateMut = useUpdateMovieMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [form, setForm] = useState({
    slug: '', name: '', age: 'T13', duration: '115', startDate: today,
    status: 'showing' as 'showing' | 'comingSoon' | 'ended', isFeatured: false,
    imagePortrait: DEFAULT_IMG, imageLandscape: DEFAULT_IMG, trailer: '', description: '',
  });
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    if (movie) {
      setForm({
        slug: movie.slug, name: movie.name, age: movie.age, duration: String(movie.duration),
        startDate: movie.startDate.slice(0, 10), status: movie.status, isFeatured: movie.isFeatured,
        imagePortrait: movie.imagePortrait, imageLandscape: movie.imageLandscape,
        trailer: movie.trailer, description: movie.description,
      });
    } else {
      setForm({ slug: '', name: '', age: 'T13', duration: '115', startDate: today, status: 'showing', isFeatured: false, imagePortrait: DEFAULT_IMG, imageLandscape: DEFAULT_IMG, trailer: '', description: '' });
    }
  }, [movie, open, today]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = { ...form, duration: Number(form.duration) };
      if (movie) {
        await updateMut.mutateAsync({ id: movie.id, payload });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã cập nhật phim.' });
      } else {
        await createMut.mutateAsync(payload);
        useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã tạo phim mới.' });
      }
      onClose();
    } catch (error) {
      setErr(mapApiErrorToFeedback(error).message);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={movie ? `Sửa phim: ${movie.name}` : 'Thêm Phim Mới'} maxWidthClass="max-w-xl">
      <form onSubmit={submit} className="max-h-[80dvh] space-y-3 overflow-y-auto p-5 text-xs text-[#333333]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 font-semibold">Tên phim *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="space-y-1 font-semibold">Slug (a-z, 0-9, -) *<input required disabled={Boolean(movie)} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} placeholder="vd: phim-moi-2026" className="w-full rounded border border-neutral-300 px-3 py-2 disabled:bg-neutral-100" /></label>
          <label className="space-y-1 font-semibold">Thời lượng (phút) *<input type="number" min={30} max={300} required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="space-y-1 font-semibold">Độ tuổi<input required value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="space-y-1 font-semibold">Ngày khởi chiếu<input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="space-y-1 font-semibold">Trạng thái
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'showing' | 'comingSoon' | 'ended' })} className="w-full rounded border border-neutral-300 px-3 py-2">
              <option value="showing">Đang chiếu</option>
              <option value="comingSoon">Sắp chiếu</option>
              <option value="ended">Ngừng chiếu</option>
            </select>
          </label>
          <label className="space-y-1 font-semibold">Ảnh Poster URL *<input type="url" required value={form.imagePortrait} onChange={(e) => setForm({ ...form, imagePortrait: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
          <label className="space-y-1 font-semibold">Ảnh Banner URL *<input type="url" required value={form.imageLandscape} onChange={(e) => setForm({ ...form, imageLandscape: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-[#F58020]" />
          Đánh dấu phim nổi bật (Featured)
        </label>
        <label className="block space-y-1 font-semibold">Mô tả ngắn<textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2" /></label>
        {err && <p className="font-semibold text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy</Button>
          <Button type="submit" size="sm" disabled={createMut.isPending || updateMut.isPending}>{movie ? 'Lưu thay đổi' : 'Tạo phim'}</Button>
        </div>
      </form>
    </Modal>
  );
}
