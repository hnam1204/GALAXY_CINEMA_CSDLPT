import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import {
  useAdminCinemaRoomsList,
  useAdminCinemasList,
  useAdminMoviesPaged,
  useBatchShowtimesMutation,
} from '../../model/useAdminCatalogQueries';

interface Props {
  open: boolean;
  onClose: () => void;
}

const PRESET_TIMES = ['09:30', '11:45', '14:00', '16:30', '19:00', '21:15', '23:00'];

function getNextVnDates(count: number): string[] {
  const out: string[] = [];
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getTime() + i * 86400 * 1000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function AdminShowtimeBatchModal({ open, onClose }: Props) {
  const datesPool = getNextVnDates(7);
  const { data: moviesData } = useAdminMoviesPaged({ page: 1, status: 'showing' });
  const { data: cinemas = [] } = useAdminCinemasList();
  const [movieId, setMovieId] = useState('');
  const [cinemaId, setCinemaId] = useState('');
  const { data: rooms = [] } = useAdminCinemaRoomsList(cinemaId);
  const [roomId, setRoomId] = useState('');
  const [dates, setDates] = useState<string[]>([datesPool[1] ?? datesPool[0]]);
  const [times, setTimes] = useState<string[]>(['19:00']);
  const [customTime, setCustomTime] = useState('');
  const [basePrice, setBasePrice] = useState('95000');
  const [skipConflicts, setSkipConflicts] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const batchMut = useBatchShowtimesMutation();

  const toggle = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const addCustomTime = () => {
    const t = customTime.trim();
    if (/^\d{2}:\d{2}$/.test(t) && !times.includes(t)) {
      setTimes([...times, t]);
      setCustomTime('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selRoom = rooms.find((r) => r.id === roomId);
    if (!movieId || !cinemaId || !roomId || dates.length === 0 || times.length === 0) return;
    setSummary(null);
    try {
      const res = await batchMut.mutateAsync({
        movieId, cinemaId, roomId, dates, times,
        format: selRoom?.format ?? '2D Phụ Đề',
        basePrice: Number(basePrice) || 95000,
        skipConflicts,
      });
      const msg = `Đã tạo ${res.createdCount} suất / Bỏ qua ${res.skippedConflicts.length} suất trùng`;
      setSummary(msg);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: msg });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Lập lịch chiếu hàng loạt" maxWidthClass="max-w-xl" isBusy={batchMut.isPending}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={movieId} onChange={(e) => setMovieId(e.target.value)} required aria-label="Chọn phim" className="rounded border px-2.5 py-2">
            <option value="">-- Chọn phim --</option>
            {(moviesData?.items ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setRoomId(''); }} required aria-label="Chọn rạp" className="rounded border px-2.5 py-2">
            <option value="">-- Chọn rạp --</option>
            {cinemas.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={roomId} onChange={(e) => setRoomId(e.target.value)} required disabled={!cinemaId} aria-label="Chọn phòng" className="rounded border px-2.5 py-2">
            <option value="">-- Chọn phòng --</option>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.format})</option>)}
          </select>
        </div>

        <div>
          <p className="mb-1 font-bold text-[#4A4A4A]">Chọn ngày chiếu ({dates.length})</p>
          <div className="flex flex-wrap gap-1.5">
            {datesPool.map((d) => (
              <button key={d} type="button" onClick={() => toggle(dates, d, setDates)} className={`rounded border px-2 py-1 font-semibold ${dates.includes(d) ? 'border-[#034EA2] bg-[#034EA2] text-white' : 'border-neutral-300 text-neutral-600'}`}>
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 font-bold text-[#4A4A4A]">Chọn khung giờ ({times.length})</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_TIMES.map((t) => (
              <button key={t} type="button" onClick={() => toggle(times, t, setTimes)} className={`rounded border px-2 py-1 font-semibold ${times.includes(t) ? 'border-[#F58020] bg-[#F58020] text-white' : 'border-neutral-300 text-neutral-600'}`}>
                {t}
              </button>
            ))}
            <div className="flex items-center gap-1">
              <input value={customTime} onChange={(e) => setCustomTime(e.target.value)} placeholder="HH:mm" className="w-16 rounded border px-1.5 py-1" />
              <button type="button" onClick={addCustomTime} className="rounded bg-neutral-200 px-2 py-1 font-bold">+</button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-1.5 font-semibold">
            Giá cơ bản:
            <input type="number" min={20000} step={5000} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="w-24 rounded border px-2 py-1" />
          </label>
          <label className="flex items-center gap-1.5 font-semibold">
            <input type="checkbox" checked={skipConflicts} onChange={(e) => setSkipConflicts(e.target.checked)} />
            Tự động bỏ qua suất trùng giờ
          </label>
        </div>

        {summary && <p className="rounded bg-emerald-50 p-2 font-bold text-emerald-700">{summary}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded border px-3 py-1.5 font-bold">Đóng</button>
          <button type="submit" disabled={batchMut.isPending} className="inline-flex items-center gap-1 rounded bg-[#034EA2] px-4 py-1.5 font-bold text-white disabled:opacity-50">
            <CalendarPlus className="h-3.5 w-3.5" /> {batchMut.isPending ? 'Đang tạo...' : `Tạo ${dates.length * times.length} suất`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
