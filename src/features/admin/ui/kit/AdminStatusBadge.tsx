import { formatAgeRating, type AgeRatingTone } from './adminFormatters';

export type BadgeTone = 'emerald' | 'amber' | 'red' | 'blue' | 'purple' | 'orange' | 'sky' | 'neutral';

const TONE_CLS: Record<BadgeTone, string> = {
  emerald: 'adm-badge-emerald',
  amber: 'adm-badge-amber',
  red: 'adm-badge-red',
  blue: 'adm-badge-blue',
  purple: 'adm-badge-purple',
  orange: 'adm-badge-orange',
  sky: 'adm-badge-sky',
  neutral: 'adm-badge-neutral',
};

const DOT_CLS: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', blue: 'bg-[#034EA2]',
  purple: 'bg-purple-500', orange: 'bg-[#F58020]', sky: 'bg-sky-500', neutral: 'bg-slate-400',
};

export function AdminStatusBadge({ label, tone, dot = true }: { label: string; tone: BadgeTone; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TONE_CLS[tone]}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLS[tone]}`} aria-hidden="true" />}
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: BadgeTone }> = {
    PAID: { label: 'Đã thanh toán', tone: 'emerald' },
    PENDING: { label: 'Chờ thanh toán', tone: 'amber' },
    CANCELLED: { label: 'Đã hủy', tone: 'red' },
    EXPIRED: { label: 'Hết hạn', tone: 'neutral' },
    REFUNDED: { label: 'Đã hoàn tiền', tone: 'purple' },
  };
  const cfg = map[status] ?? { label: status, tone: 'neutral' as BadgeTone };
  return <AdminStatusBadge label={cfg.label} tone={cfg.tone} />;
}

export function ShowtimeStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: BadgeTone }> = {
    OPEN: { label: 'Đang mở bán', tone: 'emerald' },
    CLOSED: { label: 'Đã đóng bán', tone: 'amber' },
    CANCELLED: { label: 'Đã hủy', tone: 'red' },
  };
  const cfg = map[status] ?? { label: status, tone: 'neutral' as BadgeTone };
  return <AdminStatusBadge label={cfg.label} tone={cfg.tone} />;
}

export function MovieStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: BadgeTone }> = {
    showing: { label: 'Đang chiếu', tone: 'emerald' },
    comingSoon: { label: 'Sắp chiếu', tone: 'blue' },
    ended: { label: 'Ngừng chiếu', tone: 'neutral' },
  };
  const cfg = map[status] ?? { label: status, tone: 'neutral' as BadgeTone };
  return <AdminStatusBadge label={cfg.label} tone={cfg.tone} />;
}

export function AgeRatingBadge({ age }: { age?: string | number | null }) {
  const { label, tone } = formatAgeRating(age);
  const map: Record<AgeRatingTone, BadgeTone> = {
    emerald: 'emerald', sky: 'sky', amber: 'amber', orange: 'orange', red: 'red',
  };
  return <AdminStatusBadge label={label} tone={map[tone]} dot={false} />;
}
