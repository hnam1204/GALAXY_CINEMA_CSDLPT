import { AlertTriangle } from 'lucide-react';
import { FAR_CINEMA_THRESHOLD_KM, formatDistanceKm, getCinemaDistanceKm } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';

interface FarCinemaNoticeProps {
  cinema?: { name: string; lat?: number | null; lng?: number | null } | null;
}

export function FarCinemaNotice({ cinema }: FarCinemaNoticeProps) {
  const coords = useLocationStore((s) => s.coords);
  const distKm = getCinemaDistanceKm(cinema, coords);
  if (!cinema || distKm === null || distKm <= FAR_CINEMA_THRESHOLD_KM) return null;

  return (
    <div
      data-testid="far-cinema-notice"
      className="mx-auto mt-3 flex max-w-6xl items-start gap-2 rounded border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
      <span>
        Lưu ý: Rạp bạn chọn (<strong>{cinema.name}</strong>) cách vị trí hiện tại khoảng{' '}
        <strong>{formatDistanceKm(distKm)}</strong>. Vui lòng kiểm tra kỹ cụm rạp trước khi thanh toán.
      </span>
    </div>
  );
}
