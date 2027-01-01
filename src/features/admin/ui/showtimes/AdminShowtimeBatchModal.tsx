import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import {
  useAdminCinemaRoomsList,
  useAdminCinemasList,
  useAdminMoviesPaged,
  useBatchShowtimesMutation,
} from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS,
  AdminField, AdminModalFrame, formatDateVN,
} from '../kit';

interface Props { open: boolean; onClose: () => void; }

const PRESET_TIMES = ['09:30', '11:45', '14:00', '16:30', '19:00', '21:15', '23:00'];

function getNextVnDates(count: number): string[] {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return Array.from({ length: count }, (_, i) => new Date(now.getTime() + i * 86400 * 1000).toISOString().slice(0, 10));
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
    if (/^\d{2}:\d{2}$/.test(t) && !times.includes(t)) { setTimes([...times, t]); setCustomTime(''); }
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
    <AdminModalFrame
      open={open} onClose={onClose} size="lg" isBusy={batchMut.isPending}
      title="Lập lịch chiếu hàng loạt"
      subtitle="Chọn phim, cụm rạp, phòng chiếu, ngày và khung giờ (tự động kiểm tra 15 phút dọn phòng)."
      footer={
        <>
          <button type="button" onClick={onClose} className={ADM_BTN_OUTLINE}>Đóng</button>
          <button type="submit" form="admin-batch-showtime-form" disabled={batchMut.isPending} className={ADM_BTN_NAVY}>
            <CalendarPlus className="h-3.5 w-3.5" /> {batchMut.isPending ? 'Đang tạo...' : `Tạo ${dates.length * times.length} suất`}
          </button>
        </>
      }
    >
      <form id="admin-batch-showtime-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <AdminField label="Phim" htmlFor="bs-movie" required>
            <select id="bs-movie" value={movieId} onChange={(e) => setMovieId(e.target.value)} required aria-label="Chọn phim" className={ADM_SELECT_CLS}>
              <option value="">-- Chọn phim --</option>
              {(moviesData?.items ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </AdminField>
          <AdminField label="Cụm rạp" htmlFor="bs-cinema" required>
            <select id="bs-cinema" value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setRoomId(''); }} required aria-label="Chọn rạp" className={ADM_SELECT_CLS}>
              <option value="">-- Chọn rạp --</option>
              {cinemas.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </AdminField>
          <AdminField label="Phòng chiếu" htmlFor="bs-room" required>
            <select id="bs-room" value={roomId} onChange={(e) => setRoomId(e.target.value)} required disabled={!cinemaId} aria-label="Chọn phòng" className={ADM_SELECT_CLS}>
              <option value="">-- Chọn phòng --</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.format})</option>)}
            </select>
          </AdminField>
        </div>

        <AdminField label={`Chọn ngày chiếu (${dates.length})`}>
          <div className="flex flex-wrap gap-1.5">
            {datesPool.map((d) => (
              <button key={d} type="button" onClick={() => toggle(dates, d, setDates)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${dates.includes(d) ? 'border-[#034EA2] bg-[#034EA2] text-white' : 'adm-surface'}`}>
                {formatDateVN(d)}
              </button>
            ))}
          </div>
        </AdminField>

        <AdminField label={`Chọn khung giờ (${times.length})`}>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_TIMES.map((t) => (
              <button key={t} type="button" onClick={() => toggle(times, t, setTimes)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${times.includes(t) ? 'border-[#F58020] bg-[#F58020] text-white' : 'adm-surface'}`}>
                {t}
              </button>
            ))}
            <div className="flex items-center gap-1.5">
              <input value={customTime} onChange={(e) => setCustomTime(e.target.value)} placeholder="HH:mm" className={`${ADM_INPUT_CLS} w-20 px-2.5 py-1.5`} />
              <button type="button" onClick={addCustomTime} className={`${ADM_BTN_OUTLINE} px-2.5 py-1.5`}>+</button>
            </div>
          </div>
        </AdminField>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
          <AdminField label="Giá vé cơ bản (VNĐ)" htmlFor="bs-price" required hint="VIP +20.000₫ · Sweetbox +35.000₫">
            <input id="bs-price" type="number" min={20000} step={5000} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className={ADM_INPUT_CLS} />
          </AdminField>
          <label className="flex items-center gap-2 pb-2 font-bold">
            <input type="checkbox" checked={skipConflicts} onChange={(e) => setSkipConflicts(e.target.checked)} className="accent-[#F58020]" />
            Tự động bỏ qua suất trùng giờ
          </label>
        </div>

        {summary && <p className="rounded-lg bg-emerald-500/15 px-3.5 py-2.5 font-bold text-emerald-700">{summary}</p>}
      </form>
    </AdminModalFrame>
  );
}
