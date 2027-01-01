import { useState } from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { OverlapScanResult } from '../../api/adminCatalogApi';
import { useCleanupOverlapsMutation, useScanOverlapsMutation } from '../../model/useAdminCatalogQueries';

interface Props {
  open: boolean;
  cinemaId?: string;
  onClose: () => void;
}

export function AdminOverlapCleanupModal({ open, cinemaId, onClose }: Props) {
  const [scan, setScan] = useState<OverlapScanResult | null>(null);
  const scanMut = useScanOverlapsMutation();
  const cleanMut = useCleanupOverlapsMutation();

  const runScan = async () => {
    try {
      const res = await scanMut.mutateAsync({ cinemaId: cinemaId || undefined });
      setScan(res);
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  const runDry = async () => {
    const res = await cleanMut.mutateAsync({ dryRun: true, cinemaId: cinemaId || undefined });
    useFeedbackStore.getState().pushToast({
      tone: 'info',
      message: `Dry Run: ${res.cleanableCount} suất có thể dọn, ${res.protectedCount} suất có vé được bảo vệ.`,
    });
  };

  const confirmCleanup = () => {
    useFeedbackStore.getState().openDialog({
      tone: 'warning',
      title: 'Xác nhận dọn lịch chiếu chồng giờ',
      message: `Chuyển ${scan?.cleanableCount ?? 0} suất chiếu trùng giờ CHƯA CÓ VÉ sang trạng thái CANCELLED? Các suất đã bán vé sẽ được giữ nguyên 100%.`,
      confirmLabel: 'Thực thi dọn lịch',
      cancelLabel: 'Hủy',
      onConfirm: async () => {
        const res = await cleanMut.mutateAsync({ dryRun: false, cinemaId: cinemaId || undefined });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã hủy an toàn ${res.cleanedCount} suất trùng giờ.` });
        await runScan();
      },
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Quét & Dọn lịch chiếu chồng giờ" maxWidthClass="max-w-xl" isBusy={scanMut.isPending || cleanMut.isPending}>
      <div className="space-y-3 text-xs">
        <p className="text-neutral-600">
          Hệ thống quét toàn bộ suất chiếu OPEN cùng phòng bị giao nhau về thời lượng (kèm 15 phút dọn phòng). Suất có đơn PAID/PENDING luôn được bảo vệ tuyệt đối.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={runScan} disabled={scanMut.isPending} className="inline-flex items-center gap-1 rounded bg-[#034EA2] px-3 py-1.5 font-bold text-white">
            <ShieldAlert className="h-3.5 w-3.5" /> {scanMut.isPending ? 'Đang quét...' : 'Quét ngay'}
          </button>
          {scan && scan.cleanableCount > 0 && (
            <>
              <button type="button" onClick={runDry} disabled={cleanMut.isPending} className="rounded border border-neutral-300 px-3 py-1.5 font-bold">
                Chạy thử (Dry Run)
              </button>
              <button type="button" onClick={confirmCleanup} disabled={cleanMut.isPending} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-1.5 font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" /> Dọn {scan.cleanableCount} suất trống
              </button>
            </>
          )}
        </div>

        {scan && (
          <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50 p-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded bg-white p-2"><p className="text-neutral-500">Cặp trùng</p><p className="text-base font-extrabold">{scan.totalOverlapPairs}</p></div>
              <div className="rounded bg-white p-2"><p className="text-emerald-600">Có thể dọn</p><p className="text-base font-extrabold text-emerald-700">{scan.cleanableCount}</p></div>
              <div className="rounded bg-white p-2"><p className="text-amber-600">Bảo vệ (có vé)</p><p className="text-base font-extrabold text-amber-700">{scan.protectedCount}</p></div>
            </div>
            {scan.samples.length > 0 && (
              <div className="max-h-48 space-y-1 overflow-y-auto pt-1">
                {scan.samples.map((s) => (
                  <div key={`${s.keepId}-${s.conflictId}`} className="flex items-center justify-between rounded bg-white px-2 py-1 text-[11px]">
                    <span>{s.cinemaName} • {s.roomName}: <strong>{s.keepSlot}</strong> vs <strong>{s.conflictSlot}</strong></span>
                    <span className={s.canClean ? 'font-bold text-emerald-600' : 'font-bold text-amber-600'}>
                      {s.canClean ? 'Dọn được' : 'Có vé'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
