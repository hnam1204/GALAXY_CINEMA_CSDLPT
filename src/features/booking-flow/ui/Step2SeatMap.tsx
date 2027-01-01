import { useEffect, useState } from 'react';
import { getSweetboxPair, hasOrphanSeat } from '@/shared/lib/seatRules';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { useBookingStore } from '../model/bookingStore';
import { loadShowtimeHold } from '../model/holdStorage';
import { useShowtimeSeats } from '../model/useBookingQueries';

function getSeatMeta(row: string, p: { basePrice: number; vipPrice: number; sweetboxPrice: number; seatConfig?: { vipRows: string[]; sweetboxRows: string[] } | null }) {
  if (p.seatConfig) {
    if (p.seatConfig.sweetboxRows.includes(row)) return { type: 'couple' as const, price: Math.round(p.sweetboxPrice / 2) };
    if (p.seatConfig.vipRows.includes(row)) return { type: 'vip' as const, price: p.vipPrice };
    return { type: 'standard' as const, price: p.basePrice };
  }
  if (row === 'I') return { type: 'couple' as const, price: Math.round(p.sweetboxPrice / 2) };
  if (row >= 'D' && row <= 'H') return { type: 'vip' as const, price: p.vipPrice };
  return { type: 'standard' as const, price: p.basePrice };
}

function getSeatStyle(isDisabled: boolean, isSold: boolean, isHeld: boolean, isSelected: boolean, type: 'standard' | 'vip' | 'couple') {
  if (isDisabled) return 'cursor-not-allowed border-red-200 bg-red-50 text-red-400';
  if (isSold) return 'cursor-not-allowed border-neutral-300 bg-neutral-300 text-neutral-500';
  if (isHeld) return 'cursor-not-allowed border-amber-300 bg-amber-100 text-amber-700';
  if (isSelected) return 'border-[#f58020] bg-[#f58020] font-bold text-white';
  if (type === 'vip') return 'border-[#034ea2] bg-blue-50 text-[#034ea2] hover:bg-blue-100';
  if (type === 'couple') return 'border-pink-400 bg-pink-50 text-pink-700 hover:bg-pink-100';
  return 'border-neutral-300 bg-white text-neutral-700 hover:border-[#f58020]';
}

export function Step2SeatMap() {
  const { showtimeId, holdToken, format, selectedSeats, toggleSeat, setHold, setSelection } = useBookingStore();
  const { data: seatMap, isLoading, isError, refetch } = useShowtimeSeats(showtimeId, holdToken);
  const [seatError, setSeatError] = useState('');

  useEffect(() => {
    if (!showtimeId || holdToken) return;
    const stored = loadShowtimeHold(showtimeId);
    if (stored) setHold(stored.holdToken, stored.expiresAt);
  }, [showtimeId, holdToken, setHold]);

  useEffect(() => {
    if (seatMap?.format && seatMap.format !== format) {
      setSelection({ format: seatMap.format });
    }
  }, [seatMap?.format, format, setSelection]);

  useEffect(() => {
    if (!seatMap || seatMap.myHeldSeats.length === 0 || selectedSeats.length > 0) return;
    for (const id of seatMap.myHeldSeats) {
      const row = id.charAt(0);
      const col = Number(id.slice(1)) || 1;
      if (!useBookingStore.getState().selectedSeats.some((s) => s.id === id)) {
        toggleSeat({ id, row, col, ...getSeatMeta(row, seatMap) });
      }
    }
  }, [seatMap, selectedSeats.length, toggleSeat]);

  if (isLoading) return <QueryLoadingState />;
  if (isError || !seatMap) return <QueryErrorState message="Không thể tải sơ đồ ghế suất chiếu." onRetry={() => refetch()} />;

  const disabledSet = new Set(seatMap.disabledSeats ?? []);
  const soldSet = new Set(seatMap.soldSeats);
  const heldSet = new Set(seatMap.heldSeats);
  const blockedSet = new Set([...seatMap.soldSeats, ...seatMap.heldSeats, ...disabledSet]);

  const handleSeatClick = (row: string, col: number) => {
    const id = `${row}${col}`;
    const targetIds = getSweetboxPair(id) ?? [id];
    if (targetIds.some((seatId) => blockedSet.has(seatId))) return;
    const selectedIds = selectedSeats.map((seat) => seat.id);
    if (targetIds.every((seatId) => selectedIds.includes(seatId))) {
      toggleSeat({ id, row, col, ...getSeatMeta(row, seatMap) });
      setSeatError('');
      return;
    }
    if (selectedSeats.length + targetIds.filter((seatId) => !selectedIds.includes(seatId)).length > 8) {
      setSeatError('Mỗi lượt đặt tối đa 8 ghế.');
      return;
    }
    const nextIds = [...selectedIds, ...targetIds.filter((seatId) => !selectedIds.includes(seatId))];
    if (hasOrphanSeat(seatMap.rows, seatMap.cols, blockedSet, nextIds)) {
      setSeatError('Vui lòng chọn thêm ghế cạnh bên để không để trống ghế lẻ.');
      return;
    }
    toggleSeat({ id, row, col, ...getSeatMeta(row, seatMap) });
    setSeatError('');
  };

  return (
    <div className="space-y-6 rounded-md border border-neutral-100 bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
        <span>Chọn tối đa 8 ghế cho mỗi lượt đặt</span>
        <span className="font-semibold text-[#f58020]">Đã chọn: {selectedSeats.length}/8</span>
      </div>
      {seatError && (
        <p className="rounded bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
          {seatError}
        </p>
      )}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[480px] space-y-2">
          {seatMap.rows.map((row) => (
            <div key={row} className="flex items-center justify-center gap-1.5">
              <span className="w-5 text-center text-xs font-bold text-neutral-500">{row}</span>
              <div className="flex items-center gap-1.5">
                {seatMap.cols.map((col) => {
                  const id = `${row}${col}`;
                  const sweetboxPair = getSweetboxPair(id);
                  const pairBlocked = sweetboxPair?.some((seatId) => blockedSet.has(seatId)) ?? false;
                  const isDisabled = disabledSet.has(id);
                  const isSold = soldSet.has(id) || pairBlocked;
                  const isHeld = heldSet.has(id) || pairBlocked;
                  const isSelected = selectedSeats.some((seat) => seat.id === id);
                  const meta = getSeatMeta(row, seatMap);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={isDisabled || isSold || isHeld}
                      title={isDisabled ? `Ghế ${id} đang bảo trì` : undefined}
                      onClick={() => handleSeatClick(row, col)}
                      className={`h-7 w-7 rounded border text-[11px] transition-colors ${getSeatStyle(isDisabled, isSold, isHeld, isSelected, meta.type)}`}
                    >
                      {isDisabled ? '×' : col}
                    </button>
                  );
                })}
              </div>
              <span className="w-5 text-center text-xs font-bold text-neutral-500">{row}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-md pt-2">
        <div className="h-1.5 w-full rounded-full bg-[#f58020]/70" />
        <p className="mt-1.5 text-center text-xs font-semibold uppercase tracking-widest text-neutral-400">Màn hình</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 border-t border-neutral-100 pt-4 text-xs text-neutral-600">
        <span>◼ Đã bán</span>
        <span className="text-amber-600">◼ Đang giữ</span>
        <span className="text-[#f58020]">◼ Đang chọn</span>
        {disabledSet.size > 0 && <span className="text-red-500">× Bảo trì</span>}
        <span>□ Thường ({Math.round(seatMap.basePrice / 1000)}k)</span>
        <span className="text-[#034ea2]">□ VIP ({Math.round(seatMap.vipPrice / 1000)}k)</span>
        {seatMap.rows.includes('I') && <span className="text-pink-700">□ Sweetbox ({Math.round(seatMap.sweetboxPrice / 1000)}k)</span>}
      </div>
    </div>
  );
}
