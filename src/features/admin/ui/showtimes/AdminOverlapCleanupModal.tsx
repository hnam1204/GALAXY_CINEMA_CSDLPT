import { useState } from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { OverlapScanResult } from '../../api/adminCatalogApi';
import { useCleanupOverlapsMutation, useScanOverlapsMutation } from '../../model/useAdminCatalogQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY,
  AdminModalFrame, AdminStatusBadge, formatNumberVN,
} from '../kit';

interface Props { open: boolean; cinemaId?: string; onClose: () => void; }

export function AdminOverlapCleanupModal({ open, cinemaId, onClose }: Props) {
  const [scan, setScan] = useState<OverlapScanResult | null>(null);
  const scanMut = useScanOverlapsMutation();
  const cleanMut = useCleanupOverlapsMutation();

  const runScan = async () => {
    try { setScan(await scanMut.mutateAsync({ cinemaId: cinemaId || undefined })); }
    catch (err) { useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message }); }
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

  const busy = scanMut.isPending || cleanMut.isPending;

  return (
    <AdminModalFrame
      open={open} onClose={onClose} size="lg" isBusy={busy}
      title="Quét & Dọn lịch chiếu chồng giờ"
      subtitle="Kiểm tra các suất đang mở bán bị giao thời lượng (kèm 15 phút dọn phòng)."
      footer={<button type="button" onClick={onClose} className={ADM_BTN_OUTLINE}>Đóng</button>}
    >
      <p className="adm-muted">
        Suất có đơn PAID hoặc PENDING còn hạn luôn được bảo vệ tuyệt đối, chỉ xử lý suất trống.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={runScan} disabled={busy} className={ADM_BTN_NAVY}>
          <ShieldAlert className="h-3.5 w-3.5" /> {scanMut.isPending ? 'Đang quét...' : 'Quét ngay'}
        </button>
        {scan && scan.cleanableCount > 0 && (
          <>
            <button type="button" onClick={runDry} disabled={busy} className={ADM_BTN_OUTLINE}>Chạy thử (Dry Run)</button>
            <button type="button" onClick={confirmCleanup} disabled={busy} className={ADM_BTN_PRIMARY}>
              <Sparkles className="h-3.5 w-3.5" /> Dọn {formatNumberVN(scan.cleanableCount)} suất trống
            </button>
          </>
        )}
      </div>

      {scan && (
        <div className="adm-subtle space-y-3 rounded-xl border p-3.5">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="adm-surface rounded-lg border p-2.5"><p className="adm-muted text-[11px]">Cặp trùng</p><p className="mt-0.5 text-base font-extrabold tabular-nums">{formatNumberVN(scan.totalOverlapPairs)}</p></div>
            <div className="adm-surface rounded-lg border p-2.5"><p className="text-[11px] font-semibold text-emerald-600">Có thể dọn</p><p className="mt-0.5 text-base font-extrabold tabular-nums text-emerald-600">{formatNumberVN(scan.cleanableCount)}</p></div>
            <div className="adm-surface rounded-lg border p-2.5"><p className="text-[11px] font-semibold text-amber-600">Bảo vệ (có vé)</p><p className="mt-0.5 text-base font-extrabold tabular-nums text-amber-600">{formatNumberVN(scan.protectedCount)}</p></div>
          </div>
          {scan.samples.length > 0 && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
              {scan.samples.map((s) => (
                <div key={`${s.keepId}-${s.conflictId}`} className="adm-surface flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px]">
                  <span className="truncate">{s.cinemaName} · {s.roomName}: <strong>{s.keepSlot}</strong> vs <strong>{s.conflictSlot}</strong></span>
                  <AdminStatusBadge label={s.canClean ? 'Dọn được' : 'Có vé'} tone={s.canClean ? 'emerald' : 'amber'} dot={false} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminModalFrame>
  );
}
