import { useEffect, useState } from 'react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminMovieRecord } from '../../api/adminCatalogApi';
import { useCreateMovieMutation, useUpdateMovieMutation } from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS, ADM_TEXTAREA_CLS,
  AdminField, AdminImageField, AdminModalFrame, formatAgeRating,
} from '../kit';
import { AdminMovieMetaFields, type MovieMetaDraft } from './AdminMovieMetaFields';

interface Props { open: boolean; movie: AdminMovieRecord | null; onClose: () => void; }
const AGE_OPTIONS = ['P', 'K', 'T13', 'T16', 'T18'] as const;
const splitCsv = (raw: string) => raw.split(',').map((s) => s.trim()).filter(Boolean);

export function AdminMovieFormModal({ open, movie, onClose }: Props) {
  const createMut = useCreateMovieMutation();
  const updateMut = useUpdateMovieMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [form, setForm] = useState({
    slug: '', name: '', age: 'T13', duration: '115', startDate: today,
    status: 'showing' as 'showing' | 'comingSoon' | 'ended',
    imagePortrait: '/fallback-poster.svg', imageLandscape: '/fallback-banner.svg', description: '',
    country: 'Việt Nam', categoriesText: '', directorsText: '', actorsText: '', producersText: '',
    trailer: '', isFeatured: false, isImax: false,
  });
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    if (movie) {
      setForm({
        slug: movie.slug, name: movie.name, age: formatAgeRating(movie.age).label, duration: String(movie.duration),
        startDate: movie.startDate.slice(0, 10), status: movie.status,
        imagePortrait: movie.imagePortrait, imageLandscape: movie.imageLandscape, description: movie.description,
        country: movie.country || '', categoriesText: (movie.categories ?? []).join(', '),
        directorsText: (movie.directors ?? []).join(', '), actorsText: (movie.actors ?? []).join(', '),
        producersText: (movie.producers ?? []).join(', '), trailer: movie.trailer || '',
        isFeatured: movie.isFeatured, isImax: Boolean(movie.isImax),
      });
    } else {
      setForm({
        slug: '', name: '', age: 'T13', duration: '115', startDate: today, status: 'showing',
        imagePortrait: '/fallback-poster.svg', imageLandscape: '/fallback-banner.svg', description: '',
        country: 'Việt Nam', categoriesText: '', directorsText: '', actorsText: '', producersText: '',
        trailer: '', isFeatured: false, isImax: false,
      });
    }
  }, [movie, open, today]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        slug: form.slug, name: form.name, age: form.age, duration: Number(form.duration),
        startDate: form.startDate, status: form.status, isFeatured: form.isFeatured, isImax: form.isImax,
        country: form.country.trim(), categories: splitCsv(form.categoriesText),
        directors: splitCsv(form.directorsText), actors: splitCsv(form.actorsText),
        producers: splitCsv(form.producersText), trailer: form.trailer.trim(),
        imagePortrait: form.imagePortrait, imageLandscape: form.imageLandscape, description: form.description,
      };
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

  const busy = createMut.isPending || updateMut.isPending;
  const patchMeta = (patch: Partial<MovieMetaDraft>) => setForm((prev) => ({ ...prev, ...patch }));

  return (
    <AdminModalFrame
      open={open} onClose={onClose} size="lg" isBusy={busy}
      title={movie ? `Sửa phim: ${movie.name}` : 'Thêm Phim Mới'}
      subtitle="Thông tin phim, metadata điện ảnh, định dạng IMAX & ảnh hiển thị."
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={ADM_BTN_OUTLINE}>Hủy</button>
          <button type="submit" form="admin-movie-form" disabled={busy} className={ADM_BTN_PRIMARY}>{movie ? 'Lưu thay đổi' : 'Tạo phim'}</button>
        </>
      }
    >
      <form id="admin-movie-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminField label="Tên phim" htmlFor="mv-name" required>
            <input id="mv-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Lật Mặt 8" className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Slug (a-z, 0-9, -)" htmlFor="mv-slug" required>
            <input id="mv-slug" required disabled={Boolean(movie)} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} placeholder="vd: phim-moi-2027" className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Thời lượng (phút)" htmlFor="mv-dur" required>
            <input id="mv-dur" type="number" min={30} max={300} required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Phân loại độ tuổi" htmlFor="mv-age" required>
            <select id="mv-age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className={ADM_SELECT_CLS}>
              {AGE_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </AdminField>
          <AdminField label="Ngày khởi chiếu" htmlFor="mv-date" required>
            <input id="mv-date" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Trạng thái" htmlFor="mv-status" required>
            <select id="mv-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'showing' | 'comingSoon' | 'ended' })} className={ADM_SELECT_CLS}>
              <option value="showing">Đang chiếu</option><option value="comingSoon">Sắp chiếu</option><option value="ended">Ngừng chiếu</option>
            </select>
          </AdminField>
        </div>

        <AdminMovieMetaFields value={form} onChange={patchMeta} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminImageField label="Ảnh Poster (tỷ lệ 2:3)" variant="poster" required value={form.imagePortrait} onChange={(v) => setForm({ ...form, imagePortrait: v })} />
          <AdminImageField label="Ảnh Banner (tỷ lệ 16:9)" variant="banner" required value={form.imageLandscape} onChange={(v) => setForm({ ...form, imageLandscape: v })} />
        </div>

        <AdminField label="Mô tả ngắn" htmlFor="mv-desc">
          <textarea id="mv-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={ADM_TEXTAREA_CLS} />
        </AdminField>
        {err && <p className="rounded-lg bg-red-500/10 px-3 py-2 font-semibold text-red-600">{err}</p>}
      </form>
    </AdminModalFrame>
  );
}
