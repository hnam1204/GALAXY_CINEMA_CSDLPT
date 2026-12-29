import { useState } from 'react';
import { useCinemaGroups } from '@/features/showtime';
import { Button } from '@/shared/ui/Button';
import { formatCurrency } from '@/shared/lib/format';
import {
  useAdminMovies,
  useAdminVouchers,
  useCreateShowtimeMutation,
  useCreateVoucherMutation,
  useToggleVoucherMutation,
} from '../model/useAdminQueries';

export function AdminCatalogTab() {
  const { data: movies = [] } = useAdminMovies(true);
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: vouchers = [] } = useAdminVouchers(true);
  const createShowtime = useCreateShowtimeMutation();
  const createVoucher = useCreateVoucherMutation();
  const toggleVoucher = useToggleVoucherMutation();

  const cinemas = cinemaGroups.flatMap((g) => g.cinemas);
  const [stForm, setStForm] = useState({ movieId: '', cinemaId: '', showDate: '2026-12-30', showTime: '20:00' });
  const [stMsg, setStMsg] = useState('');

  const [vForm, setVForm] = useState({ code: '', value: '20000', minOrder: '100000', maxUsage: '100' });
  const [vMsg, setVMsg] = useState('');

  const handleAddShowtime = async (e: React.FormEvent) => {
    e.preventDefault();
    setStMsg('');
    try {
      await createShowtime.mutateAsync({
        movieId: stForm.movieId || movies[0]?.id || '',
        cinemaId: stForm.cinemaId || cinemas[0]?.id || '',
        showDate: stForm.showDate,
        showTime: stForm.showTime,
        format: '2D Phụ Đề',
        basePrice: 75000,
        vipPrice: 95000,
        sweetboxPrice: 190000,
      });
      setStMsg('Đã tạo suất chiếu mới.');
    } catch (err) {
      setStMsg(err instanceof Error ? err.message : 'Lỗi tạo suất chiếu.');
    }
  };

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setVMsg('');
    try {
      await createVoucher.mutateAsync({
        code: vForm.code.trim().toUpperCase(),
        discountType: 'FIXED',
        value: Number(vForm.value),
        minOrder: Number(vForm.minOrder),
        maxUsage: Number(vForm.maxUsage),
      });
      setVForm({ code: '', value: '20000', minOrder: '100000', maxUsage: '100' });
      setVMsg('Đã tạo voucher mới.');
    } catch (err) {
      setVMsg(err instanceof Error ? err.message : 'Lỗi tạo voucher.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={handleAddShowtime} className="space-y-3 rounded-lg border border-neutral-200 bg-white p-5">
        <h3 className="text-sm font-bold uppercase text-[#333333]">Thêm Suất Chiếu Nhanh</h3>
        <select
          value={stForm.movieId}
          onChange={(e) => setStForm({ ...stForm, movieId: e.target.value })}
          className="w-full rounded border border-neutral-300 px-3 py-2 text-xs"
        >
          <option value="">Chọn phim...</option>
          {movies.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <select
          value={stForm.cinemaId}
          onChange={(e) => setStForm({ ...stForm, cinemaId: e.target.value })}
          className="w-full rounded border border-neutral-300 px-3 py-2 text-xs"
        >
          <option value="">Chọn rạp...</option>
          {cinemas.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={stForm.showDate}
            onChange={(e) => setStForm({ ...stForm, showDate: e.target.value })}
            className="rounded border border-neutral-300 px-3 py-2 text-xs"
          />
          <input
            type="time"
            value={stForm.showTime}
            onChange={(e) => setStForm({ ...stForm, showTime: e.target.value })}
            className="rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <Button type="submit" size="sm" disabled={createShowtime.isPending}>Thêm suất chiếu</Button>
        {stMsg && <p className="text-xs font-semibold text-[#034ea2]">{stMsg}</p>}
      </form>

      <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
        <form onSubmit={handleAddVoucher} className="space-y-3">
          <h3 className="text-sm font-bold uppercase text-[#333333]">Quản Lý Voucher</h3>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Mã (VD: TET2026)"
              value={vForm.code}
              onChange={(e) => setVForm({ ...vForm, code: e.target.value })}
              className="rounded border border-neutral-300 px-3 py-2 text-xs uppercase"
            />
            <input
              type="number"
              required
              placeholder="Giảm (đ)"
              value={vForm.value}
              onChange={(e) => setVForm({ ...vForm, value: e.target.value })}
              className="rounded border border-neutral-300 px-3 py-2 text-xs"
            />
          </div>
          <Button type="submit" size="sm" disabled={createVoucher.isPending}>Tạo voucher</Button>
          {vMsg && <p className="text-xs font-semibold text-[#034ea2]">{vMsg}</p>}
        </form>

        <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2 text-xs">
          {vouchers.map((v) => (
            <div key={v.code} className="flex items-center justify-between py-2">
              <div>
                <p className="font-bold text-[#333333]">{v.code} (-{formatCurrency(v.value)})</p>
                <p className="text-neutral-500">Đã dùng: {v.usedCount}/{v.maxUsage}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleVoucher.mutate({ code: v.code, isActive: !v.isActive })}
                className={`rounded px-2.5 py-1 font-bold ${v.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'}`}
              >
                {v.isActive ? 'Đang bật' : 'Đã tắt'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
