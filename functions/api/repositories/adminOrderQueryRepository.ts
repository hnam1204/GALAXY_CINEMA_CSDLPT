import { parseJsonArray, queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';
import { vnDateRangeToUtc } from '../lib/vnDateRange';
import { LIVE_STATUS_SQL } from './bookingLifecycleRepository';
import type { AdminOrderListFilters, AdminOrderListItem, AdminOrderStatusCounts } from './adminOrderTypes';

export function sortSeatsNatural(seats: readonly string[]): string[] {
  return [...seats].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

interface OrderRow {
  id: string; booking_code: string; status: string; movie_name: string; cinema_name: string;
  room_name: string; show_date: string; show_time: string; format: string; seat_snapshot: string | null;
  checked_in_at: string | null; created_at: string; paid_at: string | null; total_amount: number;
  voucher_code: string | null; discount_amount: number; stars_used: number;
  customer_name: string | null; customer_email: string | null; customer_phone: string | null;
}

function buildOrderWhere(filters: Omit<AdminOrderListFilters, 'page' | 'limit'>) {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.status !== 'ALL') {
    if (filters.status === 'PENDING') clauses.push("b.status = 'PENDING' AND b.expires_at > datetime('now')");
    else if (filters.status === 'EXPIRED') clauses.push("(b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')))");
    else { clauses.push('b.status = ?'); params.push(filters.status); }
  }
  if (filters.cinemaId) { clauses.push('s.cinema_id = ?'); params.push(filters.cinemaId); }
  if (filters.movieId) { clauses.push('s.movie_id = ?'); params.push(filters.movieId); }
  const { startUtc, endUtcExclusive } = vnDateRangeToUtc(filters.dateFrom, filters.dateTo, 366);
  if (startUtc) { clauses.push('b.created_at >= ?'); params.push(startUtc); }
  if (endUtcExclusive) { clauses.push('b.created_at < ?'); params.push(endUtcExclusive); }
  if (filters.q) {
    const q = filters.q.trim();
    if (/^GLX[A-Z0-9]{6}$/i.test(q)) { clauses.push('b.booking_code = ?'); params.push(q.toUpperCase()); }
    else if (/^0\d{8,10}$/.test(q)) { clauses.push("u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?"); params.push(q); }
    else if (q.includes('@')) { clauses.push('lower(u.email) = ?'); params.push(q.toLowerCase()); }
    else { clauses.push('(b.booking_code = ? OR lower(u.email) = ?)'); params.push(q.toUpperCase(), q.toLowerCase()); }
  }
  return { where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

const FROM_JOINS = `FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
  INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id
  INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id`;

async function attachSeats(db: D1Database, rows: OrderRow[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  for (let i = 0; i < rows.length; i += 45) {
    const chunk = rows.slice(i, i + 45).map((r) => r.id);
    const seats = await queryAll<{ booking_id: string; seat_code: string }>(
      db, `SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (${chunk.map(() => '?').join(', ')})`, ...chunk,
    );
    for (const s of seats) map.set(s.booking_id, [...(map.get(s.booking_id) ?? []), s.seat_code]);
  }
  return map;
}

function mapOrderRow(row: OrderRow, seatMap: Map<string, string[]>, isAdmin: boolean): AdminOrderListItem {
  const liveSeats = seatMap.get(row.id) ?? [];
  const seats = sortSeatsNatural(liveSeats.length > 0 ? liveSeats : parseJsonArray<string>(row.seat_snapshot));
  const base: AdminOrderListItem = {
    id: row.id, bookingCode: row.booking_code, status: row.status, movieName: row.movie_name, cinemaName: row.cinema_name,
    roomName: row.room_name, showDate: row.show_date, showTime: row.show_time, format: row.format, seats, checkedInAt: row.checked_in_at, createdAt: row.created_at,
  };
  return !isAdmin ? base : {
    ...base, paidAt: row.paid_at, totalAmount: row.total_amount, voucherCode: row.voucher_code,
    discountAmount: row.discount_amount, starsUsed: row.stars_used, customerName: row.customer_name, customerEmail: row.customer_email, customerPhone: row.customer_phone,
  };
}

const SELECT_COLS = `SELECT b.id, b.booking_code, ${LIVE_STATUS_SQL}, m.name AS movie_name, c.name AS cinema_name,
  r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at,
  b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used,
  u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone ${FROM_JOINS}`;

export async function listAdminOrders(
  db: D1Database,
  filters: AdminOrderListFilters,
  isAdmin: boolean,
): Promise<{ items: AdminOrderListItem[]; page: number; limit: number; total: number; statusCounts: AdminOrderStatusCounts }> {
  const page = Math.max(1, filters.page);
  const limit = Math.min(50, Math.max(1, filters.limit));
  const { where, params } = buildOrderWhere(filters);
  const baseNoStatus = buildOrderWhere({ ...filters, status: 'ALL' });
  const offset = (page - 1) * limit;
  const [countRow, countsRow, rows] = await Promise.all([
    queryFirst<{ total: number }>(db, `SELECT COUNT(*) AS total ${FROM_JOINS} ${where}`, ...params),
    queryFirst<{ all_c: number; pending_c: number; paid_c: number; cancelled_c: number; expired_c: number; refunded_c: number }>(
      db,
      `SELECT COUNT(*) AS all_c,
         SUM(CASE WHEN b.status = 'PENDING' AND b.expires_at > datetime('now') THEN 1 ELSE 0 END) AS pending_c,
         SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_c,
         SUM(CASE WHEN b.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_c,
         SUM(CASE WHEN b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')) THEN 1 ELSE 0 END) AS expired_c,
         SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_c
       ${FROM_JOINS} ${baseNoStatus.where}`,
      ...baseNoStatus.params,
    ),
    queryAll<OrderRow>(db, `${SELECT_COLS} ${where} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`, ...params, limit, offset),
  ]);
  const seatMap = await attachSeats(db, rows);
  return {
    items: rows.map((row) => mapOrderRow(row, seatMap, isAdmin)),
    page, limit, total: Number(countRow?.total ?? 0),
    statusCounts: {
      ALL: Number(countsRow?.all_c ?? 0), PENDING: Number(countsRow?.pending_c ?? 0),
      PAID: Number(countsRow?.paid_c ?? 0), CANCELLED: Number(countsRow?.cancelled_c ?? 0),
      EXPIRED: Number(countsRow?.expired_c ?? 0), REFUNDED: Number(countsRow?.refunded_c ?? 0),
    },
  };
}

export async function exportAdminOrdersRows(db: D1Database, filters: Omit<AdminOrderListFilters, 'page' | 'limit'>) {
  const { where, params } = buildOrderWhere(filters);
  const rows = await queryAll<OrderRow>(db, `${SELECT_COLS} ${where} ORDER BY b.created_at DESC, b.id DESC LIMIT 2001`, ...params);
  if (rows.length > 2000) throw new ApiError(400, 'EXPORT_LIMIT_EXCEEDED', 'Vượt quá giới hạn 2.000 dòng xuất CSV. Vui lòng thu hẹp khoảng ngày.');
  const seatMap = await attachSeats(db, rows);
  return rows.map((row) => mapOrderRow(row, seatMap, true));
}
