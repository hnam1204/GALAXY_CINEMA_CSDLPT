export interface UpcomingVnDate {
  value: string;
  label: string;
}

function getVnDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day') };
}

export function getUpcomingVnDates(days = 7): UpcomingVnDate[] {
  const safeDays = Math.max(1, Math.min(31, Math.floor(days)));
  const now = new Date();
  const vn = getVnDateParts(now);
  const base = new Date(Date.UTC(vn.year, vn.month - 1, vn.day));
  const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return Array.from({ length: safeDays }, (_, index) => {
    const date = new Date(base.getTime() + index * 86400000);
    const value = date.toISOString().slice(0, 10);
    const day = date.getUTCDate().toString().padStart(2, '0');
    const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
    const prefix = index === 0 ? 'Hôm nay' : index === 1 ? 'Ngày mai' : weekdays[date.getUTCDay()];
    return { value, label: `${prefix} ${day}/${month}` };
  });
}
