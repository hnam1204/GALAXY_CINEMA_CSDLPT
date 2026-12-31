import { useState } from 'react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import type { Cinema } from '@/features/showtime';
import type { AdminMovieItem } from '../api/adminApi';
import { useCreateShowtimeMutation } from '../model/useAdminQueries';

interface AdminShowtimeFormProps {
  movies: AdminMovieItem[];
  cinemas: Cinema[];
}

export function AdminShowtimeForm({ movies, cinemas }: AdminShowtimeFormProps) {
  const createShowtime = useCreateShowtimeMutation();
  const [form, setForm] = useState({ movieId: '', cinemaId: '', showDate: getUpcomingVnDates(1)[0].value, showTime: '20:00' });
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    try {
      await createShowtime.mutateAsync({
        movieId: form.movieId || movies[0]?.id || '',
        cinemaId: form.cinemaId || cinemas[0]?.id || '',
        showDate: form.showDate,
        showTime: form.showTime,
        format: '2D Phụ Đề',
        basePrice: 75000,
        vipPrice: 95000,
        sweetboxPrice: 190000,
      });
      setFeedback({ ok: true, text: 'Đã tạo suất chiếu mới.' });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã tạo suất chiếu mới thành công.' });
    } catch (error) {
      setFeedback({ ok: false, text: mapApiErrorToFeedback(error).message });
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-neutral-200 bg-white p-5">
      <h3 className="text-sm font-bold uppercase text-[#333333]">Thêm Suất Chiếu Nhanh</h3>
      <select value={form.movieId} onChange={(event) => setForm({ ...form, movieId: event.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2 text-xs">
        <option value="">Chọn phim...</option>
        {movies.map((movie) => <option key={movie.id} value={movie.id}>{movie.name}</option>)}
      </select>
      <select value={form.cinemaId} onChange={(event) => setForm({ ...form, cinemaId: event.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2 text-xs">
        <option value="">Chọn rạp...</option>
        {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={form.showDate} onChange={(event) => setForm({ ...form, showDate: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
        <input type="time" value={form.showTime} onChange={(event) => setForm({ ...form, showTime: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
      </div>
      <Button type="submit" size="sm" disabled={createShowtime.isPending}>Thêm suất chiếu</Button>
      {feedback && <p className={`text-xs font-semibold ${feedback.ok ? 'text-emerald-600' : 'text-red-600'}`}>{feedback.text}</p>}
    </form>
  );
}
