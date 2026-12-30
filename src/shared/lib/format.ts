export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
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
