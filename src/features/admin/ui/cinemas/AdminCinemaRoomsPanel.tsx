import { useState } from 'react';
import { Grid3X3, Pencil } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminCinemaRecord, AdminRoomRecord } from '../../api/adminCatalogApi';
import {
  useAdminCinemaRoomsList,
  useCreateRoomMutation,
  useUpdateRoomMutation,
} from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS,
  AdminField, AdminStatusBadge, formatNumberVN,
} from '../kit';
import { AdminRoomSeatMapModal } from './AdminRoomSeatMapModal';

const FORMATS = ['2D', '2D Phụ Đề', 'IMAX', '4DX', 'Dolby Atmos'];

export function AdminCinemaRoomsPanel({ cinema }: { cinema: AdminCinemaRecord | null }) {
  const { data: rooms = [], isLoading } = useAdminCinemaRoomsList(cinema?.id ?? '');
  const createRoom = useCreateRoomMutation();
  const updateRoom = useUpdateRoomMutation();
  const [name, setName] = useState('');
  const [format, setFormat] = useState('2D');
  const [rowsCount, setRowsCount] = useState('9');
  const [colsCount, setColsCount] = useState('10');
  const [seatMapRoom, setSeatMapRoom] = useState<AdminRoomRecord | null>(null);

  if (!cinema) {
    return (
      <div className="adm-surface adm-muted rounded-xl border border-dashed p-6 text-center text-xs">
        Chọn một cụm rạp bên trái để quản lý phòng chiếu.
      </div>
    );
  }

  const totalCapacity = Math.max(0, (Number(rowsCount) || 0) * (Number(colsCount) || 0));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRoom.mutateAsync({ cinemaId: cinema.id, name: name.trim(), format, rowsCount: Number(rowsCount), colsCount: Number(colsCount) });
      setName('');
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã thêm phòng chiếu mới.' });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  const handleRenamePrompt = (id: string, currentName: string) => {
    useFeedbackStore.getState().openDialog({
      tone: 'info',
      title: `Đổi tên phòng chiếu`,
      message: `Nhập tên mới cho phòng "${currentName}" thuộc ${cinema.name}.`,
      confirmLabel: 'Lưu tên phòng',
      cancelLabel: 'Hủy',
      inputConfig: { label: 'Tên phòng mới', placeholder: currentName, minLength: 2 },
      onConfirm: async (nextName) => {
        try {
          await updateRoom.mutateAsync({ id, payload: { name: nextName?.trim() || currentName } });
          useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã cập nhật tên phòng chiếu.' });
        } catch (err) {
          useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
        }
      },
    });
  };

  return (
    <div className="adm-surface space-y-4 rounded-xl border p-4 text-xs">
      <div>
        <h3 className="text-sm font-extrabold uppercase text-[#034EA2]">Phòng chiếu — {cinema.name}</h3>
        <p className="adm-muted mt-0.5 text-[11px]">{cinema.address}</p>
      </div>

      <form onSubmit={handleAdd} className="adm-subtle space-y-3 rounded-xl border p-3.5">
        <AdminField label="Tên phòng chiếu" htmlFor="rm-name" required>
          <input id="rm-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Phòng 6 - IMAX" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Định dạng chiếu" htmlFor="rm-fmt" required>
          <select id="rm-fmt" value={format} onChange={(e) => setFormat(e.target.value)} className={ADM_SELECT_CLS}>
            {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </AdminField>
        <div className="grid grid-cols-2 gap-2.5">
          <AdminField label="Số hàng ghế" htmlFor="rm-rows" required>
            <input id="rm-rows" type="number" min={4} max={14} required value={rowsCount} onChange={(e) => setRowsCount(e.target.value)} className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Số cột ghế" htmlFor="rm-cols" required>
            <input id="rm-cols" type="number" min={6} max={16} required value={colsCount} onChange={(e) => setColsCount(e.target.value)} className={ADM_INPUT_CLS} />
          </AdminField>
        </div>
        <p className="adm-muted text-[11px] font-semibold tabular-nums">
          Sức chứa dự kiến: <strong className="text-[#034EA2]">{formatNumberVN(totalCapacity)} ghế</strong> ({Number(rowsCount) >= 9 ? 'Có hàng Sweetbox' : 'Sơ đồ tiêu chuẩn'})
        </p>
        <button type="submit" disabled={createRoom.isPending} className={`${ADM_BTN_PRIMARY} w-full`}>
          Thêm phòng chiếu
        </button>
      </form>

      {isLoading ? <p className="adm-muted">Đang tải danh sách phòng...</p> : (
        <div className="divide-y divide-[var(--adm-border-subtle)]">
          {rooms.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-bold">{r.name}</p>
                  <AdminStatusBadge label={r.format} tone="blue" dot={false} />
                  {r.disabledSeats?.length > 0 && <AdminStatusBadge label={`${r.disabledSeats.length} bảo trì`} tone="red" dot={false} />}
                </div>
                <p className="adm-muted mt-0.5 text-[11px] tabular-nums">
                  {r.rowsCount} hàng × {r.colsCount} cột ({formatNumberVN(r.totalSeats)} ghế · {r.rowsCount >= 9 ? 'Có Sweetbox' : 'Tiêu chuẩn'})
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" onClick={() => setSeatMapRoom(r)} className="inline-flex items-center gap-1 rounded-lg border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] transition-colors hover:bg-[#034EA2]/10">
                  <Grid3X3 className="h-3 w-3" /> Sơ đồ ghế
                </button>
                <button type="button" onClick={() => handleRenamePrompt(r.id, r.name)} className={`${ADM_BTN_OUTLINE} px-2 py-1 text-[11px]`} aria-label={`Đổi tên ${r.name}`}>
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AdminRoomSeatMapModal room={seatMapRoom} cinemaName={cinema.name} onClose={() => setSeatMapRoom(null)} />
    </div>
  );
}
