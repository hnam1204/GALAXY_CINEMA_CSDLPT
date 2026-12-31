import { Loader2, LocateFixed } from 'lucide-react';
import type { GeoCoords } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';

interface LocateNearestButtonProps {
  onLocated?: (coords: GeoCoords) => void;
  className?: string;
}

export function LocateNearestButton({ onLocated, className = '' }: LocateNearestButtonProps) {
  const status = useLocationStore((s) => s.status);
  const requestGpsLocation = useLocationStore((s) => s.requestGpsLocation);
  const isLocating = status === 'locating';

  const handleClick = async () => {
    const coords = await requestGpsLocation();
    if (coords && onLocated) onLocated(coords);
  };

  return (
    <button
      type="button"
      disabled={isLocating}
      onClick={() => void handleClick()}
      className={`inline-flex items-center gap-1.5 rounded border border-[#034EA2]/30 bg-blue-50/70 px-3 py-2 text-xs font-bold text-[#034EA2] transition-colors hover:bg-blue-100 disabled:opacity-60 ${className}`}
    >
      {isLocating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{isLocating ? 'Đang định vị...' : 'Gần tôi nhất'}</span>
    </button>
  );
}
