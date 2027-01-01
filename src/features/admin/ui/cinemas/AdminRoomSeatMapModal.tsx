import { useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminRoomRecord } from '../../api/adminCatalogApi';
import { useUpdateRoomSeatMapMutation } from '../../model/useAdminSeatMapQueries';
import { ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, AdminModalFrame } from '../kit';

interface Props { room: AdminRoomRecord | null; cinemaName: string; onClose: () => void; }
type RowTier = 'standard' | 'vip' | 'sweetbox';

function getRowLetters(count: number): string[] {
  return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
}

function defaultTiers(rows: string[]): Record<string, RowTier> {
  const map: Record<string, RowTier> = {};
  for (const r of rows) {
    if (r === 'I') map[r] = 'sweetbox';
    else if (r >= 'D' && r <= 'H') map[r] = 'vip';
    else map[r] = 'standard';
  }
  return map;
}

const TIER_LABEL: Record<RowTier, { text: string; cls: string }> = {
  standard: { text: 'Thường', cls: 'adm-surface border' },
  vip: { text: 'VIP', cls: 'border-[#034EA2]/40 bg-[#034EA2]/15 text-[#034EA2]' },
  sweetbox: { text: 'Sweetbox', cls: 'border-pink-500/40 bg-pink-500/15 text-pink-600' },
};

export function AdminRoomSeatMapModal({ room, cinemaName, onClose }: Props) {
  const saveMut = useUpdateRoomSeatMapMutation();
  const [disabled, setDisabled] = useState<string[]>([]);
  const [tiers, setTiers] = useState<Record<string, RowTier>>({});

  useEffect(() => {
    if (!room) return;
    const rows = getRowLetters(room.rowsCount);
    setDisabled(room.disabledSeats ?? []);
    if (room.seatConfig) {
      const vipSet = new Set(room.seatConfig.vipRows);
      const swSet = new Set(room.seatConfig.sweetboxRows);
      const m: Record<string, RowTier> = {};
      for (const r of rows) m[r] = swSet.has(r) ? 'sweetbox' : vipSet.has(r) ? 'vip' : 'standard';
      setTiers(m);
    } else {
      setTiers(defaultTiers(rows));
    }
  }, [room]);

  if (!room) return null;
  const rows = getRowLetters(room.rowsCount);
  const cols = Array.from({ length: room.colsCount }, (_, i) => i + 1);
  const disabledSet = new Set(disabled);

  const toggleSeat = (code: string) => {
    setDisabled((prev) => (prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]));
  };

  const cycleRowTier = (row: string) => {
    setTiers((prev) => {
      const cur = prev[row] ?? 'standard';
      const next: RowTier = cur === 'standard' ? 'vip' : cur === 'vip' ? 'sweetbox' : 'standard';
      return { ...prev, [row]: next };
    });
  };

  const handleSave = async () => {
    const vipRows = rows.filter((r) => tiers[r] === 'vip');
    const sweetboxRows = rows.filter((r) => tiers[r] === 'sweetbox');
    try {
      await saveMut.mutateAsync({ id: room.id, disabledSeats: disabled, seatConfig: { vipRows, sweetboxRows } });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã lưu sơ đồ ghế ${room.name} (${disabled.length} ghế bảo trì).` });
      onClose();
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <AdminModalFrame
      open={Boolean(room)} onClose={onClose} size="xl" isBusy={saveMut.isPending}
      title={`Sơ đồ ghế — ${room.name}`}
      subtitle={`${cinemaName} · Bấm từng ghế để khóa/mở bảo trì, bấm nhãn hàng để đổi hạng Thường / VIP / Sweetbox.`}
      footer={
        <>
          <button type="button" onClick={() => setDisabled([])} disabled={saveMut.isPending || disabled.length === 0} className={ADM_BTN_OUTLINE}>Mở khóa tất cả ({disabled.length})</button>
          <button type="button" onClick={onClose} disabled={saveMut.isPending} className={ADM_BTN_OUTLINE}>Đóng</button>
          <button type="button" onClick={() => void handleSave()} disabled={saveMut.isPending} className={ADM_BTN_PRIMARY}>Lưu sơ đồ ghế</button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="mx-auto max-w-md">
          <div className="h-1.5 w-full rounded-full bg-[#F58020]/70" />
          <p className="adm-muted mt-1 text-center text-[10px] font-bold uppercase tracking-widest">Màn hình chiếu</p>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[560px] space-y-1.5">
            {rows.map((row) => {
              const tier = tiers[row] ?? 'standard';
              const meta = TIER_LABEL[tier];
              return (
                <div key={row} className="flex items-center justify-center gap-1.5">
                  <button type="button" onClick={() => cycleRowTier(row)} title="Bấm đổi hạng hàng ghế" className={`w-20 shrink-0 rounded border px-1.5 py-1 text-[10px] font-bold transition-colors ${meta.cls}`}>
                    {row} · {meta.text}
                  </button>
                  <div className="flex items-center gap-1">
                    {cols.map((col) => {
                      const code = `${row}${col}`;
                      const isOff = disabledSet.has(code);
                      const seatCls = isOff
                        ? 'border-red-500/60 bg-red-500/20 text-red-600'
                        : tier === 'vip'
                          ? 'border-[#034EA2]/50 bg-[#034EA2]/10 text-[#034EA2] hover:bg-[#034EA2]/20'
                          : tier === 'sweetbox'
                            ? 'border-pink-500/50 bg-pink-500/10 text-pink-600 hover:bg-pink-500/20'
                            : 'adm-surface border hover:border-[#F58020]';
                      return (
                        <button key={code} type="button" onClick={() => toggleSeat(code)} aria-label={`Ghế ${code}${isOff ? ' đang bảo trì' : ''}`} className={`flex h-7 w-7 items-center justify-center rounded border text-[10px] font-bold transition-colors ${seatCls}`}>
                          {isOff ? <Wrench className="h-3 w-3" /> : col}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="adm-border flex flex-wrap items-center justify-center gap-4 border-t pt-3 text-[11px] font-semibold">
          <span>□ Thường</span>
          <span className="text-[#034EA2]">■ VIP</span>
          <span className="text-pink-600">■ Sweetbox</span>
          <span className="inline-flex items-center gap-1 text-red-600"><Wrench className="h-3 w-3" /> Bảo trì ({disabled.length} ghế)</span>
        </div>
      </div>
    </AdminModalFrame>
  );
}
