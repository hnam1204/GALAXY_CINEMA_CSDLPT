import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import {
  useAdminCinemaRoomsList, useAdminCinemasList, useAdminMoviesPaged, useBatchShowtimesMutation,
} from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_INPUT_CLS, ADM_SELECT_CLS,
  AdminField, AdminModalFrame, formatDateVN,
} from '../kit';

interface Props { open: boolean; onClose: () => void; }
const PRESET_TIMES = ['09:30', '11:45', '14:00', '16:30', '19:00', '21:15', '23:00'];
const FORMATS = ['2D Phụ Đề', '2D Lồng Tiếng', 'IMAX', '4DX', 'Dolby Atmos'];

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
  const [format, setFormat] = useState('2D Phụ Đề');
  const [dates, setDates] = useState<string[]>([datesPool[1] ?? datesPool[0]]);
  const [times, setTimes] = useState<string[]>(['19:00']);
  const [customTime, setCustomTime] = useState('');
  const [basePrice, setBasePrice] = useState('95000');
  const [vipPrice, setVipPrice] = useState('115000');
  const [sweetboxPrice, setSweetboxPrice] = useState('130000');
  const [skipConflicts, setSkipConflicts] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const batchMut = useBatchShowtimesMutation();

  const toggle = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };
  const onBaseChange = (val: string) => {
    setBasePrice(val);
    const n = Number(val);
    if (Number.isFinite(n) && n >= 20000) { setVipPrice(String(n + 20000)); setSweetboxPrice(String(n + 35000)); }
  };
  const addCustomTime = () => {
    const t = customTime.trim();
    if (/^\d{2}:\d{2}$/.test(t) && !times.includes(t)) { setTimes([...times, t]); setCustomTime(''); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movieId || !cinemaId || !roomId || dates.length === 0 || times.length === 0) return;
    setSummary(null);
    try {
      const res = await batchMut.mutateAsync({
        movieId, cinemaId, roomId, dates, times, format,
        basePrice: Number(basePrice) || 95000, vipPrice: Number(vipPrice) || undefined,
        sweetboxPrice: Number(sweetboxPrice) || undefined, skipConflicts,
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
      subtitle="Chọn phim, phòng, khung giờ và thiết lập 3 hạng giá (Thường / VIP / Sweetbox)."
      footer={
        <>
          <button type="button" onClick={onClose} className={ADM_BTN_OUTLINE}>Đóng</button>
          <button type="submit" form="admin-batch-showtime-form" disabled={batchMut.isPending} className={ADM_BTN_NAVY}>
            <CalendarPlus className="h-3.5 w-3.5" /> {batchMut.isPending ? 'Đang tạo...' : `Tạo ${dates.length * times.length} suất`}
          </button>
        </>
      }
    >
      <form id="admin-batch-showtime-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminField label="Phim" htmlFor="bs-movie" required>
            <select id="bs-movie" aria-label="Chọn phim" value={movieId} onChange={(e) => setMovieId(e.target.value)} required className={ADM_SELECT_CLS}>
              <option value="">-- Chọn phim --</option>
              {(moviesData?.items ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </AdminField>
          <AdminField label="Cụm rạp" htmlFor="bs-cinema" required>
            <select id="bs-cinema" aria-label="Chọn rạp" value={cinemaId} onChange={(e) => { setCinemaId(e.target.value); setRoomId(''); }} required className={ADM_SELECT_CLS}>
              <option value="">-- Chọn rạp --</option>
              {cinemas.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </AdminField>
          <AdminField label="Phòng chiếu" htmlFor="bs-room" required>
            <select id="bs-room" aria-label="Chọn phòng" value={roomId} onChange={(e) => { const rid = e.target.value; setRoomId(rid); const r = rooms.find((x) => x.id === rid); if (r) setFormat(r.format); }} required disabled={!cinemaId} className={ADM_SELECT_CLS}>
              <option value="">-- Chọn phòng --</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.format})</option>)}
            </select>
          </AdminField>
          <AdminField label="Định dạng chiếu" htmlFor="bs-fmt" required>
            <select id="bs-fmt" value={format} onChange={(e) => setFormat(e.target.value)} className={ADM_SELECT_CLS}>
              {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </AdminField>
        </div>

        <AdminField label={`Chọn ngày chiếu (${dates.length})`}>
          <div className="flex flex-wrap gap-1.5">
            {datesPool.map((d) => (
              <button key={d} type="button" onClick={() => toggle(dates, d, setDates)} className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${dates.includes(d) ? 'border-[#034EA2] bg-[#034EA2] text-white' : 'adm-surface'}`}>
                {formatDateVN(d)}
              </button>
            ))}
          </div>
        </AdminField>

        <AdminField label={`Chọn khung giờ (${times.length})`}>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_TIMES.map((t) => (
              <button key={t} type="button" onClick={() => toggle(times, t, setTimes)} className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${times.includes(t) ? 'border-[#F58020] bg-[#F58020] text-white' : 'adm-surface'}`}>{t}</button>
            ))}
            <div className="flex items-center gap-1.5">
              <input value={customTime} onChange={(e) => setCustomTime(e.target.value)} placeholder="HH:mm" className={`${ADM_INPUT_CLS} w-20 px-2.5 py-1.5`} />
              <button type="button" onClick={addCustomTime} className={`${ADM_BTN_OUTLINE} px-2.5 py-1.5`}>+</button>
            </div>
          </div>
        </AdminField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <AdminField label="Giá Thường (VNĐ)" htmlFor="bs-price" required><input id="bs-price" type="number" min={20000} step={5000} value={basePrice} onChange={(e) => onBaseChange(e.target.value)} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Giá VIP (VNĐ)" htmlFor="bs-vip" required><input id="bs-vip" type="number" min={20000} step={5000} value={vipPrice} onChange={(e) => setVipPrice(e.target.value)} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Giá Sweetbox (VNĐ)" htmlFor="bs-sw" required><input id="bs-sw" type="number" min={20000} step={5000} value={sweetboxPrice} onChange={(e) => setSweetboxPrice(e.target.value)} className={ADM_INPUT_CLS} /></AdminField>
        </div>

        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={skipConflicts} onChange={(e) => setSkipConflicts(e.target.checked)} className="accent-[#F58020]" />
          Tự động bỏ qua suất trùng giờ (dọn phòng 15 phút)
        </label>
        {summary && <p className="rounded-lg bg-emerald-500/15 px-3.5 py-2.5 font-bold text-emerald-700">{summary}</p>}
      </form>
    </AdminModalFrame>
  );
}
