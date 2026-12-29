import { Star } from 'lucide-react';

interface RatingBadgeProps {
  rate?: number;
}

export function RatingBadge({ rate }: RatingBadgeProps) {
  if (!rate || rate <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-xs font-bold text-white backdrop-blur-[2px]">
      <Star className="h-3 w-3 fill-[#f5c518] text-[#f5c518]" />
      {rate.toFixed(1)}
    </span>
  );
}
