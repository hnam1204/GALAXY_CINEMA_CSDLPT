export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

export function formatDisplayName(raw: string): string {
  return raw
    .trim()
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    .replace(/\s+/g, ' ');
}

export function splitDisplayName(raw: string): { lastAndMiddle: string; firstName: string } {
  const normalized = formatDisplayName(raw);
  if (!normalized) return { lastAndMiddle: '', firstName: '' };
  const parts = normalized.split(' ');
  if (parts.length === 1) return { lastAndMiddle: '', firstName: parts[0] };
  return {
    lastAndMiddle: parts.slice(0, -1).join(' '),
    firstName: parts[parts.length - 1],
  };
}

export function getAvatarInitials(raw: string): string {
  const normalized = formatDisplayName(raw);
  if (!normalized) return 'CV';
  const parts = normalized.split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function parseDateSafe(raw: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const sqliteDateTime = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?$/.exec(raw);
  const parts = dateOnly || sqliteDateTime;
  if (parts) {
    const year = Number(parts[1]);
    const month = Number(parts[2]);
    const day = Number(parts[3]);
    const date = sqliteDateTime
      ? new Date(Date.UTC(year, month - 1, day, Number(parts[4]), Number(parts[5]), Number(parts[6])))
      : new Date(year, month - 1, day);
    const valid = sqliteDateTime
      ? date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      : date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    if (!valid) return null;
    return date;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const d = parseDateSafe(dateStr);
  if (!d) return dateStr;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTimeVn(raw: string): string {
  const date = parseDateSafe(raw);
  return date?.toLocaleString('vi-VN', {
    dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh',
  }) ?? '—';
}

export function sortSeatsNatural(seats: readonly string[]): string[] {
  return [...seats].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export const sortSeatCodes = sortSeatsNatural;

export function formatTicketSeats(seats: readonly string[], status: string): string {
  const codes = sortSeatsNatural(seats).join(', ');
  if (['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(status)) {
    return codes ? `${codes} · Đã nhả ghế` : 'Đã nhả ghế';
  }
  return codes || '—';
}
