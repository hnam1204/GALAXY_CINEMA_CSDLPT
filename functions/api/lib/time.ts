const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const SHOWTIME_CUTOFF_MS = 15 * 60 * 1000;
const CHECKIN_BEFORE_MS = 60 * 60 * 1000;
const CHECKIN_AFTER_MS = 30 * 60 * 1000;

export type CheckinWindowStatus = 'TOO_EARLY' | 'VALID' | 'EXPIRED';

export function getVnNowDate(now: Date = new Date()): string {
  return new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

export function parseVnShowtimeUtcMs(showDate: string, showTime: string): number {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(showDate);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(showTime);
  if (!dateMatch || !timeMatch) throw new Error('Invalid Vietnam showtime');
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new Error('Invalid Vietnam showtime');
  }
  const localMs = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(localMs);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month
    || check.getUTCDate() !== day || check.getUTCHours() !== hour || check.getUTCMinutes() !== minute) {
    throw new Error('Invalid Vietnam showtime');
  }
  return localMs - VN_OFFSET_MS;
}

export function isShowtimeBookable(
  showDate: string,
  showTime: string,
  nowMs: number = Date.now(),
): boolean {
  return parseVnShowtimeUtcMs(showDate, showTime) - nowMs >= SHOWTIME_CUTOFF_MS;
}

export function getCheckinWindowStatus(
  showDate: string,
  showTime: string,
  nowMs: number = Date.now(),
): CheckinWindowStatus {
  const diffMs = parseVnShowtimeUtcMs(showDate, showTime) - nowMs;
  if (diffMs > CHECKIN_BEFORE_MS) return 'TOO_EARLY';
  if (diffMs < -CHECKIN_AFTER_MS) return 'EXPIRED';
  return 'VALID';
}
