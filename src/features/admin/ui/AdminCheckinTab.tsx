import { useState } from 'react';
import { AlertTriangle, CheckCircle2, QrCode, XCircle } from 'lucide-react';
import { ApiError } from '@/shared/api/httpClient';
import { sortSeatsNatural, formatDateTimeVn } from '@/shared/lib/format';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { CheckinSuccessResponse } from '../api/adminApi';
import { useCheckinMutation } from '../model/useAdminQueries';
import { ADM_BTN_PRIMARY, ADM_INPUT_CLS, AdminPageHeader, formatDateVN, formatRoomDisplay } from './kit';

type CheckinResult =
  | { kind: 'valid'; data: CheckinSuccessResponse }
  | { kind: 'already'; message: string }
  | { kind: 'invalid'; message: string };

export function AdminCheckinTab({ role }: { role: string }) {
  const checkinMutation = useCheckinMutation();
  const [input, setInput] = useState('');
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<'qr' | 'manual'>('qr');
  const [result, setResult] = useState<CheckinResult | null>(null);

  const executeCheckin = async (payload: { qrToken?: string; bookingCode?: string; reason?: string }) => {
    setResult(null);
    try {
      const data = await checkinMutation.mutateAsync(payload);
      setResult({ kind: 'valid', data });
      setInput('');
      setReason('');
    } catch (error) {
      const already = error instanceof ApiError && error.code === 'ALREADY_CHECKED_IN';
      setResult({ kind: already ? 'already' : 'invalid', message: mapApiErrorToFeedback(error).message });
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    if (mode === 'manual') {
      const code = raw.toUpperCase();
      const trimmedReason = reason.trim();
      useFeedbackStore.getState().openDialog({
        dedupeKey: `MANUAL_CHECKIN_${code}`,
        priority: 1,
        tone: 'warning',
        title: `Xác nhận soát vé thủ công ${code}?`,
        message: `Hệ thống sẽ ghi nhận check-in thủ công cho mã vé ${code} với lý do: "${trimmedReason || '(chưa nhập)'}".`,
        confirmLabel: 'Xác nhận soát vé',
        cancelLabel: 'Quay lại',
        onConfirm: () => executeCheckin({ bookingCode: code, reason: trimmedReason }),
      });
      return;
    }
    void executeCheckin({ qrToken: raw });
  };

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Soát Vé QR & Check-in Cửa Rạp"
        description="Xác thực chữ ký HMAC-SHA256 trên vé điện tử của khách hàng."
      />

      <div className="adm-surface max-w-2xl space-y-5 rounded-xl border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <QrCode className="h-5 w-5 text-[#F58020]" />
            Soát Vé QR / Mã Đặt Vé
          </div>

          {role === 'ADMIN' && (
            <div className="adm-subtle inline-flex rounded-lg border p-0.5 text-xs font-bold">
              <button type="button" onClick={() => setMode('qr')} className={`rounded-md px-3 py-1.5 transition-colors ${mode === 'qr' ? 'bg-[#034EA2] text-white' : 'adm-muted'}`}>Quét QR</button>
              <button type="button" onClick={() => setMode('manual')} className={`rounded-md px-3 py-1.5 transition-colors ${mode === 'manual' ? 'bg-[#034EA2] text-white' : 'adm-muted'}`}>Nhập mã thủ công</button>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'qr' ? 'Quét QR token...' : 'Nhập mã vé (VD: GLX849201)...'}
              className={`${ADM_INPUT_CLS} min-w-[200px] flex-1 py-2.5 text-sm`}
            />
            <button type="submit" disabled={checkinMutation.isPending} className={`${ADM_BTN_PRIMARY} px-5 py-2.5 text-sm`}>
              {checkinMutation.isPending ? 'Đang kiểm tra...' : 'Soát vé'}
            </button>
          </div>
          {mode === 'qr' && role === 'STAFF' && <p className="adm-muted text-xs">STAFF chỉ được soát bằng QR hợp lệ.</p>}
          {mode === 'manual' && (
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Lý do nhập mã thủ công, tối thiểu 5 ký tự"
              className={`${ADM_INPUT_CLS} py-2.5 text-sm`}
            />
          )}
        </form>

        {result?.kind === 'valid' && (
          <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm">
            <div className="flex items-center gap-2 text-base font-extrabold text-emerald-600">
              <CheckCircle2 className="h-6 w-6 shrink-0" /> VÉ HỢP LỆ — MỜI KHÁCH VÀO RẠP
            </div>
            <p><strong>Phim:</strong> {result.data.movieName}</p>
            <p><strong>Rạp / Phòng:</strong> {formatRoomDisplay(result.data.cinemaName, result.data.roomName, result.data.format).primary}</p>
            <p className="tabular-nums"><strong>Suất chiếu:</strong> {result.data.showTime} ({formatDateVN(result.data.showDate)})</p>
            <p><strong>Ghế:</strong> <span className="font-mono font-bold text-[#034EA2]">{sortSeatsNatural(result.data.seats).join(', ')}</span></p>
            <p className="text-xs font-semibold text-emerald-600">Soát lúc: {formatDateTimeVn(result.data.checkedInAt)}</p>
          </div>
        )}

        {result?.kind === 'already' && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-500" />
            <div>
              <p className="font-extrabold text-amber-600">VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ</p>
              <p className="mt-1 text-xs">{result.message}</p>
            </div>
          </div>
        )}

        {result?.kind === 'invalid' && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm">
            <XCircle className="h-6 w-6 shrink-0 text-red-500" />
            <div>
              <p className="font-extrabold text-red-600">VÉ KHÔNG HỢP LỆ</p>
              <p className="mt-1 text-xs">{result.message}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
