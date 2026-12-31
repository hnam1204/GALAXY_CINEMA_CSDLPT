import { queryAll, queryFirst } from '../lib/db';
import { enumerateVnDates, vnDateRangeToUtc } from '../lib/vnDateRange';

export interface RevenueSummaryResponse {
  dateFrom: string; dateTo: string; grossPaidAmount: number; paidOrdersCount: number;
  paidTicketsCount: number; paidTicketSubtotal: number; paidComboSubtotal: number;
  actualReceivedAmount: number; overpaidDifference: number; refundedAmount: number;
  refundedOrdersCount: number; totalVoucherDiscount: number; totalStarsDiscount: number;
  dailySeries: { date: string; grossPaidAmount: number; actualReceivedAmount: number; paidOrdersCount: number; refundedOrdersCount: number }[];
  byCinema: { cinemaId: string; cinemaName: string; revenue: number; ordersCount: number; ticketsCount: number; sharePercent: number }[];
  byMovie: { movieId: string; movieName: string; revenue: number; ordersCount: number; ticketsCount: number; sharePercent: number }[];
}

export async function getAdminRevenueSummary(
  db: D1Database, params: { dateFrom: string; dateTo: string; cinemaId?: string },
): Promise<RevenueSummaryResponse> {
  const { startUtc, endUtcExclusive } = vnDateRangeToUtc(params.dateFrom, params.dateTo, 90);
  const dates = enumerateVnDates(params.dateFrom, params.dateTo);
  const cinemaClause = params.cinemaId ? ' AND s.cinema_id = ?' : '';
  const baseArgs = params.cinemaId ? [startUtc, endUtcExclusive, params.cinemaId] : [startUtc, endUtcExclusive];

  const [kpi, received, dailyPaid, dailyRecv, cinemaRows, movieRows] = await Promise.all([
    queryFirst<{
      gross_paid: number; paid_orders: number; paid_tickets: number; ticket_sub: number; combo_sub: number;
      refunded_amt: number; refunded_orders: number; voucher_disc: number; stars_disc: number;
    }>(
      db,
      `SELECT
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid,
         SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS paid_tickets,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bs.price), 0) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS ticket_sub,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bc.quantity * bc.unit_price), 0) FROM booking_combos bc WHERE bc.booking_id = b.id) ELSE 0 END), 0) AS combo_sub,
         COALESCE(SUM(CASE WHEN b.status = 'REFUNDED' THEN b.total_amount ELSE 0 END), 0) AS refunded_amt,
         SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.voucher_discount ELSE 0 END), 0) AS voucher_disc,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.stars_discount ELSE 0 END), 0) AS stars_disc
       FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
       WHERE b.status IN ('PAID', 'REFUNDED')
         AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? ${cinemaClause}`,
      ...baseArgs,
    ),
    queryFirst<{ actual_received: number; overpaid_diff: number }>(
      db,
      `SELECT COALESCE(SUM(p.amount), 0) AS actual_received,
         COALESCE(SUM(CASE WHEN p.status = 'OVERPAID_MATCHED' THEN p.discrepancy_amount ELSE 0 END), 0) AS overpaid_diff
       FROM payment_transactions p
       LEFT JOIN bookings b ON b.id = p.booking_id
       LEFT JOIN showtimes s ON s.id = b.showtime_id
       WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED')
         AND p.created_at >= ? AND p.created_at < ? ${cinemaClause}`,
      ...baseArgs,
    ),
    queryAll<{ vn_date: string; gross_paid: number; paid_orders: number; refunded_orders: number }>(
      db,
      `SELECT date(COALESCE(b.paid_at, b.created_at), '+7 hours') AS vn_date,
         COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid,
         SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders,
         SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders
       FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id
       WHERE b.status IN ('PAID', 'REFUNDED')
         AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? ${cinemaClause}
       GROUP BY vn_date`,
      ...baseArgs,
    ),
    queryAll<{ vn_date: string; actual_received: number }>(
      db,
      `SELECT date(p.created_at, '+7 hours') AS vn_date, COALESCE(SUM(p.amount), 0) AS actual_received
       FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN showtimes s ON s.id = b.showtime_id
       WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED')
         AND p.created_at >= ? AND p.created_at < ? ${cinemaClause}
       GROUP BY vn_date`,
      ...baseArgs,
    ),
    queryAll<{ cinema_id: string; cinema_name: string; revenue: number; orders_count: number; tickets_count: number }>(
      db,
      `SELECT s.cinema_id, c.name AS cinema_name, COALESCE(SUM(b.total_amount), 0) AS revenue,
         COUNT(*) AS orders_count,
         COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_count
       FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN cinemas c ON c.id = s.cinema_id
       WHERE b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? ${cinemaClause}
       GROUP BY s.cinema_id, c.name ORDER BY revenue DESC`,
      ...baseArgs,
    ),
    queryAll<{ movie_id: string; movie_name: string; revenue: number; orders_count: number; tickets_count: number }>(
      db,
      `SELECT s.movie_id, m.name AS movie_name, COALESCE(SUM(b.total_amount), 0) AS revenue,
         COUNT(*) AS orders_count,
         COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_count
       FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id
       WHERE b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? ${cinemaClause}
       GROUP BY s.movie_id, m.name ORDER BY revenue DESC`,
      ...baseArgs,
    ),
  ]);

  const grossPaidAmount = Number(kpi?.gross_paid ?? 0);
  const paidMap = new Map(dailyPaid.map((r) => [r.vn_date, r]));
  const recvMap = new Map(dailyRecv.map((r) => [r.vn_date, Number(r.actual_received ?? 0)]));
  const share = (rev: number) => (grossPaidAmount > 0 ? Math.round((rev / grossPaidAmount) * 1000) / 10 : 0);

  return {
    dateFrom: params.dateFrom, dateTo: params.dateTo, grossPaidAmount,
    paidOrdersCount: Number(kpi?.paid_orders ?? 0), paidTicketsCount: Number(kpi?.paid_tickets ?? 0),
    paidTicketSubtotal: Number(kpi?.ticket_sub ?? 0), paidComboSubtotal: Number(kpi?.combo_sub ?? 0),
    actualReceivedAmount: Number(received?.actual_received ?? 0),
    overpaidDifference: Number(received?.overpaid_diff ?? 0),
    refundedAmount: Number(kpi?.refunded_amt ?? 0), refundedOrdersCount: Number(kpi?.refunded_orders ?? 0),
    totalVoucherDiscount: Number(kpi?.voucher_disc ?? 0), totalStarsDiscount: Number(kpi?.stars_disc ?? 0),
    dailySeries: dates.map((date) => ({
      date, grossPaidAmount: Number(paidMap.get(date)?.gross_paid ?? 0),
      actualReceivedAmount: recvMap.get(date) ?? 0,
      paidOrdersCount: Number(paidMap.get(date)?.paid_orders ?? 0),
      refundedOrdersCount: Number(paidMap.get(date)?.refunded_orders ?? 0),
    })),
    byCinema: cinemaRows.map((r) => ({ cinemaId: r.cinema_id, cinemaName: r.cinema_name, revenue: Number(r.revenue), ordersCount: Number(r.orders_count), ticketsCount: Number(r.tickets_count), sharePercent: share(Number(r.revenue)) })),
    byMovie: movieRows.map((r) => ({ movieId: r.movie_id, movieName: r.movie_name, revenue: Number(r.revenue), ordersCount: Number(r.orders_count), ticketsCount: Number(r.tickets_count), sharePercent: share(Number(r.revenue)) })),
  };
}
