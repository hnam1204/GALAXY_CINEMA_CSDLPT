import { ApiError } from './response';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseValidDateUtcMidnightMs(dateStr: string): number {
  const m = DATE_RE.exec(dateStr);
  if (!m) throw new ApiError(400, 'INVALID_DATE_RANGE', 'Định dạng ngày phải là YYYY-MM-DD');
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() + 1 !== mo || check.getUTCDate() !== d) {
    throw new ApiError(400, 'INVALID_DATE_RANGE', 'Ngày không hợp lệ');
  }
  return ms;
}

function toSqliteUtc(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
}

export function vnDateRangeToUtc(
  dateFrom?: string,
  dateTo?: string,
  maxDays = 90,
): { startUtc?: string; endUtcExclusive?: string; days?: number } {
  if (!dateFrom && !dateTo) return {};
  const fromMs = dateFrom ? parseValidDateUtcMidnightMs(dateFrom) : undefined;
  const toMs = dateTo ? parseValidDateUtcMidnightMs(dateTo) : undefined;
  if (fromMs !== undefined && toMs !== undefined) {
    if (fromMs > toMs) {
      throw new ApiError(400, 'INVALID_DATE_RANGE', 'Ngày bắt đầu không được lớn hơn ngày kết thúc');
    }
    const days = Math.floor((toMs - fromMs) / DAY_MS) + 1;
    if (days > maxDays) {
      throw new ApiError(400, 'INVALID_DATE_RANGE', `Khoảng thời gian tối đa là ${maxDays} ngày`);
    }
    return {
      startUtc: toSqliteUtc(fromMs - VN_OFFSET_MS),
      endUtcExclusive: toSqliteUtc(toMs + DAY_MS - VN_OFFSET_MS),
      days,
    };
  }
  return {
    startUtc: fromMs !== undefined ? toSqliteUtc(fromMs - VN_OFFSET_MS) : undefined,
    endUtcExclusive: toMs !== undefined ? toSqliteUtc(toMs + DAY_MS - VN_OFFSET_MS) : undefined,
  };
}

export function enumerateVnDates(dateFrom: string, dateTo: string): string[] {
  const fromMs = parseValidDateUtcMidnightMs(dateFrom);
  const toMs = parseValidDateUtcMidnightMs(dateTo);
  const count = Math.floor((toMs - fromMs) / DAY_MS) + 1;
  return Array.from({ length: count }, (_, i) => new Date(fromMs + i * DAY_MS).toISOString().slice(0, 10));
}
