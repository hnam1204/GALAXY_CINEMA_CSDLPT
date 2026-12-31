import { useState } from 'react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import type { AdminCinemaRecord } from '../../api/adminCatalogApi';
import {
  useAdminCinemaRoomsList,
  useCreateRoomMutation,
  useUpdateRoomMutation,
} from '../../model/useAdminCatalogQueries';

const FORMATS = ['2D', '2D Phụ Đề', 'IMAX', '4DX', 'Dolby Atmos'];

export function AdminCinemaRoomsPanel({ cinema }: { cinema: AdminCinemaRecord | null }) {
  const { data: rooms = [], isLoading } = useAdminCinemaRoomsList(cinema?.id ?? '');
  const createRoom = useCreateRoomMutation();
  const updateRoom = useUpdateRoomMutation();
  const [name, setName] = useState('');
  const [format, setFormat] = useState('2D');
  const [rowsCount, setRowsCount] = useState('9');
  const [colsCount, setColsCount] = useState('10');

  if (!cinema) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-6 text-center text-xs text-neutral-500">
        Chọn một cụm rạp bên trái để quản lý phòng chiếu.
      </div>
    );
  }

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

  const handleRename = async (id: string, currentName: string) => {
    try {
      await updateRoom.mutateAsync({ id, payload: { name: `${currentName} *` } });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã cập nhật phòng chiếu.' });
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 text-xs text-[#333333]">
      <div>
        <h3 className="text-sm font-extrabold uppercase text-[#034EA2]">Phòng chiếu — {cinema.name}</h3>
        <p className="text-[11px] text-neutral-500">{cinema.address}</p>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-2 gap-2 rounded border border-neutral-200 bg-neutral-50 p-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên phòng (VD: Phòng 6)" className="col-span-2 rounded border border-neutral-300 bg-white px-2.5 py-1.5" />
        <select value={format} onChange={(e) => setFormat(e.target.value)} className="rounded border border-neutral-300 bg-white px-2.5 py-1.5">
          {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <div className="flex gap-1">
          <input type="number" min={4} max={14} value={rowsCount} onChange={(e) => setRowsCount(e.target.value)} aria-label="Số hàng" className="w-1/2 rounded border border-neutral-300 bg-white px-2 py-1.5" />
          <input type="number" min={6} max={16} value={colsCount} onChange={(e) => setColsCount(e.target.value)} aria-label="Số cột" className="w-1/2 rounded border border-neutral-300 bg-white px-2 py-1.5" />
        </div>
        <Button type="submit" size="sm" disabled={createRoom.isPending} className="col-span-2">Thêm phòng chiếu</Button>
      </form>

      {isLoading ? <p className="text-neutral-500">Đang tải phòng...</p> : (
        <div className="divide-y divide-neutral-100">
          {rooms.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-bold">{r.name} <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] text-[#034EA2]">{r.format}</span></p>
                <p className="text-[11px] text-neutral-500">{r.rowsCount} hàng × {r.colsCount} cột ({r.totalSeats} ghế · {r.rowsCount >= 9 ? 'Có Sweetbox' : 'Tiêu chuẩn'})</p>
              </div>
              <button type="button" onClick={() => void handleRename(r.id, r.name)} className="rounded border border-neutral-300 px-2 py-1 text-[11px] font-semibold hover:bg-neutral-50">Đánh dấu</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
