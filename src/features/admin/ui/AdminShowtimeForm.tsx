import { useState } from 'react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import type { Cinema } from '@/features/showtime';
import type { AdminMovieItem } from '../api/adminApi';
import { useCreateShowtimeMutation, useAdminRooms } from '@/features/admin/model/useAdminQueries';

interface AdminShowtimeFormProps {
  movies: AdminMovieItem[];
  cinemas: Cinema[];
}

export function AdminShowtimeForm({ movies, cinemas }: AdminShowtimeFormProps) {
  const createShowtime = useCreateShowtimeMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [form, setForm] = useState({ movieId: '', cinemaId: '', roomId: '', showDate: today, showTime: '20:00' });
  const { data: rooms = [], isLoading, isError, refetch } = useAdminRooms(form.cinemaId);
  const room = rooms.find((item) => item.id === form.roomId && item.cinemaId === form.cinemaId);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!room || !form.movieId || createShowtime.isPending) return;
    setFeedback(null);
    try {
      await createShowtime.mutateAsync({
        ...form,
        format: room.format,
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
      <select required aria-label="Phim" value={form.movieId} onChange={(event) => setForm({ ...form, movieId: event.target.value })} className="w-full rounded border border-neutral-300 px-3 py-2 text-xs">
        <option value="">Chọn phim...</option>
        {movies.map((movie) => <option key={movie.id} value={movie.id}>{movie.name}</option>)}
      </select>
      <select required aria-label="Rạp" value={form.cinemaId} onChange={(event) => setForm({ ...form, cinemaId: event.target.value, roomId: '' })} className="w-full rounded border border-neutral-300 px-3 py-2 text-xs">
        <option value="">Chọn rạp...</option>
        {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
      </select>
      <select
        aria-label="Phòng chiếu"
        required
        value={form.roomId}
        disabled={!form.cinemaId || isLoading || !rooms.length}
        onChange={(event) => setForm({ ...form, roomId: event.target.value })}
        className="w-full rounded border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100"
      >
        <option value="">{isLoading ? 'Đang tải phòng…' : form.cinemaId && !rooms.length && !isError ? 'Rạp chưa có phòng' : 'Chọn phòng chiếu…'}</option>
        {rooms.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.format})</option>)}
      </select>
      {isError && <button type="button" onClick={() => void refetch()} className="text-xs text-red-600">Không tải được phòng. Thử lại</button>}
      <div className="grid grid-cols-2 gap-2">
        <input required aria-label="Ngày chiếu" type="date" min={today} value={form.showDate} onChange={(event) => setForm({ ...form, showDate: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
        <input required aria-label="Giờ chiếu" type="time" value={form.showTime} onChange={(event) => setForm({ ...form, showTime: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
      </div>
      <Button type="submit" size="sm" disabled={!form.movieId || !room || createShowtime.isPending}>Thêm suất chiếu</Button>
      {feedback && <p className={`text-xs font-semibold ${feedback.ok ? 'text-emerald-600' : 'text-red-600'}`}>{feedback.text}</p>}
    </form>
  );
}
