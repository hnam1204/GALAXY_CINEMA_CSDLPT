import { useState } from 'react';
import { AlertTriangle, CheckCircle2, QrCode, XCircle } from 'lucide-react';
import { ApiError } from '@/shared/api/httpClient';
import { Button } from '@/shared/ui/Button';
import type { CheckinSuccessResponse } from '../api/adminApi';
import { useCheckinMutation } from '../model/useAdminQueries';

type CheckinResult =
  | { kind: 'valid'; data: CheckinSuccessResponse }
  | { kind: 'already'; message: string }
  | { kind: 'invalid'; message: string };

export function AdminCheckinTab() {
  const checkinMutation = useCheckinMutation();
  const [input, setInput] = useState('');
  const [result, setResult] = useState<CheckinResult | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    setResult(null);
    const payload = raw.includes('.') ? { qrToken: raw } : { bookingCode: raw.toUpperCase() };
    try {
      const data = await checkinMutation.mutateAsync(payload);
      setResult({ kind: 'valid', data });
      setInput('');
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ALREADY_CHECKED_IN') {
        setResult({ kind: 'already', message: error.message });
      } else {
        setResult({
          kind: 'invalid',
          message: error instanceof Error ? error.message : 'Vé không hợp lệ.',
        });
      }
    }
  };

  return (
    <div className="max-w-2xl space-y-5 rounded-lg border border-neutral-200 bg-white p-6">
      <div className="flex items-center gap-2 text-base font-bold text-[#333333]">
        <QrCode className="h-5 w-5 text-[#f58020]" />
        Soát Vé QR / Mã Đặt Vé
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Quét QR token hoặc nhập mã vé (VD: GLX849201)..."
          className="flex-1 rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#034ea2]"
        />
        <Button type="submit" disabled={checkinMutation.isPending}>
          {checkinMutation.isPending ? 'Đang kiểm tra...' : 'Soát vé'}
        </Button>
      </form>

      {result?.kind === 'valid' && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 space-y-2 text-sm text-emerald-900">
          <div className="flex items-center gap-2 text-base font-extrabold text-emerald-700">
            <CheckCircle2 className="h-6 w-6" /> VÉ HỢP LỆ — MỜI KHÁCH VÀO RẠP
          </div>
          <p><strong>Phim:</strong> {result.data.movieName}</p>
          <p><strong>Rạp / Phòng:</strong> {result.data.cinemaName} — {result.data.roomName} ({result.data.format})</p>
          <p><strong>Suất chiếu:</strong> {result.data.showTime} ({result.data.showDate})</p>
          <p><strong>Ghế:</strong> {result.data.seats.join(', ')}</p>
          <p className="text-xs text-emerald-700">Soát lúc: {result.data.checkedInAt}</p>
        </div>
      )}

      {result?.kind === 'already' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
          <div>
            <p className="font-extrabold text-amber-800">VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ</p>
            <p className="mt-1 text-xs">{result.message}</p>
          </div>
        </div>
      )}

      {result?.kind === 'invalid' && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 flex items-start gap-3 text-sm text-red-900">
          <XCircle className="h-6 w-6 shrink-0 text-red-600" />
          <div>
            <p className="font-extrabold text-red-700">VÉ KHÔNG HỢP LỆ</p>
            <p className="mt-1 text-xs">{result.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
