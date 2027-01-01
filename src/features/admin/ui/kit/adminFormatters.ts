export type AgeRatingTone = 'emerald' | 'sky' | 'amber' | 'orange' | 'red';

export interface FormattedAgeRating {
  label: 'P' | 'K' | 'T13' | 'T16' | 'T18';
  tone: AgeRatingTone;
}

const vnNumFmt = new Intl.NumberFormat('vi-VN');

export function formatNumberVN(value: number): string {
  return vnNumFmt.format(Number.isFinite(value) ? value : 0);
}

export function formatCurrencyVN(value: number): string {
  return `${formatNumberVN(Math.round(Number.isFinite(value) ? value : 0))} ₫`;
}

export function formatDateVN(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const raw = isoDate.slice(0, 10);
  const parts = raw.split('-');
  if (parts.length !== 3) return raw;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatAgeRating(raw?: string | number | null): FormattedAgeRating {
  const s = String(raw ?? '').trim().toUpperCase();
  if (!s || s === '0' || s === 'P') return { label: 'P', tone: 'emerald' };
  if (s === 'K') return { label: 'K', tone: 'sky' };
  if (s === '13' || s === 'T13' || s === 'C13') return { label: 'T13', tone: 'amber' };
  if (s === '16' || s === 'T16' || s === 'C16') return { label: 'T16', tone: 'orange' };
  if (s === '18' || s === 'T18' || s === 'C18') return { label: 'T18', tone: 'red' };
  return { label: 'T13', tone: 'amber' };
}

export function formatRoomDisplay(cinemaName: string, roomName: string, format: string): { primary: string; showFormatPill: boolean } {
  const normRoom = roomName.trim().toLowerCase();
  const normFmt = format.trim().toLowerCase();
  const redundant = Boolean(normFmt && normRoom.includes(normFmt));
  return {
    primary: `${cinemaName} · ${roomName}`,
    showFormatPill: !redundant && Boolean(format.trim()),
  };
}

export function formatVoucherUsage(used: number, max: number): string {
  if (!max || max <= 0) return `${formatNumberVN(used)} / Không giới hạn`;
  return `${formatNumberVN(used)} / ${formatNumberVN(max)}`;
}
