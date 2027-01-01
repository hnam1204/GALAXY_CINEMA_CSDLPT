import type { Hono } from 'hono';
import { z } from 'zod';
import { buildUtf8Csv } from '../lib/csvSafe';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { getVnNowDate } from '../lib/time';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  adminCancelPendingOrder,
  adminRefundPaidOrder,
  getAdminOrderDetail,
} from '../repositories/adminOrderDetailRepository';
import { exportAdminOrdersRows, listAdminOrders } from '../repositories/adminOrderQueryRepository';
import type { OrderStatusFilter } from '../repositories/adminOrderTypes';
import { buildAuditLogStatement } from '../repositories/auditLogRepository';
import { getAuditActorMeta } from './adminRouteShared';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const statuses = ['ALL', 'PENDING', 'PAID', 'CANCELLED', 'EXPIRED', 'REFUNDED'] as const;

const orderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(statuses).default('ALL'),
  cinemaId: z.string().trim().max(128).optional(),
  movieId: z.string().trim().max(128).optional(),
  dateFrom: z.string().trim().regex(dateRe).optional(),
  dateTo: z.string().trim().regex(dateRe).optional(),
  q: z.string().trim().max(120).optional(),
});

const orderCodeSchema = z.string().trim().regex(/^[A-Za-z0-9]{6,20}$/, 'Mã đơn không hợp lệ');
const cancelBodySchema = z.object({ reason: z.string().trim().min(5).max(300) });
const refundBodySchema = z.object({
  reason: z.string().trim().min(5).max(300),
  refundReference: z.string().trim().max(80).optional(),
});

function parseQuery<T>(raw: Record<string, string>, schema: z.ZodType<T>): T {
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (v.trim() !== '') cleaned[k] = v.trim();
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) throw new ApiError(400, 'INVALID_QUERY', parsed.error.issues[0]?.message || 'Tham số không hợp lệ');
  return parsed.data;
}

async function parseReasonBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new ApiError(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ'); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, 'ADMIN_REASON_REQUIRED', 'Vui lòng nhập lý do tối thiểu 5 ký tự');
  return parsed.data;
}

export function registerAdminOrderRoutes(app: Hono<AppEnv>) {
  app.get('/admin/orders', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const q = parseQuery(context.req.query(), orderListQuerySchema);
    const isAdmin = context.get('user')?.role === 'ADMIN';
    return success(context, await listAdminOrders(context.env.DB, { ...q, status: q.status as OrderStatusFilter }, isAdmin));
  });

  app.get('/admin/orders/export', requireAuth, requireRole(['ADMIN']), async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-export:${audit.actorUserId}`, 20, 15);
    const q = parseQuery(context.req.query(), orderListQuerySchema);
    const rows = await exportAdminOrdersRows(context.env.DB, { ...q, status: q.status as OrderStatusFilter });
    const headers = [
      'Mã vé', 'Trạng thái', 'Phim', 'Rạp', 'Phòng', 'Ngày chiếu', 'Giờ chiếu', 'Ghế',
      'Khách hàng', 'Email', 'SĐT', 'Tổng tiền (VND)', 'Voucher', 'Giảm giá (VND)',
      'Stars dùng', 'Check-in', 'Ngày tạo (UTC)', 'Thanh toán (UTC)',
    ];
    const csv = buildUtf8Csv(headers, rows.map((r) => [
      r.bookingCode, r.status, r.movieName, r.cinemaName, r.roomName, r.showDate, r.showTime,
      r.seats.join(' '), r.customerName ?? '', r.customerEmail ?? '', r.customerPhone ?? '',
      r.totalAmount ?? 0, r.voucherCode ?? '', r.discountAmount ?? 0, r.starsUsed ?? 0,
      r.checkedInAt ?? '', r.createdAt, r.paidAt ?? '',
    ]));
    await buildAuditLogStatement(context.env.DB, {
      ...audit, action: 'ORDERS_EXPORTED', targetType: 'order_export', targetId: `csv:${getVnNowDate()}`,
      after: { count: rows.length, status: q.status, cinemaId: q.cinemaId ?? null, dateFrom: q.dateFrom ?? null, dateTo: q.dateTo ?? null },
    }).run();
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="cinemaverse-orders-${getVnNowDate()}.csv"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  });

  app.get('/admin/orders/:code', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const code = orderCodeSchema.safeParse(context.req.param('code'));
    if (!code.success) throw new ApiError(400, 'INVALID_QUERY', 'Mã đơn không hợp lệ');
    const isAdmin = context.get('user')?.role === 'ADMIN';
    return success(context, await getAdminOrderDetail(context.env.DB, code.data, isAdmin));
  });

  app.post('/admin/orders/:code/cancel', requireAuth, requireRole(['ADMIN']), async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-cancel:${audit.actorUserId}`, 30, 15);
    const code = orderCodeSchema.safeParse(context.req.param('code'));
    if (!code.success) throw new ApiError(400, 'INVALID_QUERY', 'Mã đơn không hợp lệ');
    const body = await parseReasonBody(context.req.raw, cancelBodySchema);
    return success(context, await adminCancelPendingOrder(context.env.DB, code.data, body.reason, audit));
  });

  app.post('/admin/orders/:code/refund', requireAuth, requireRole(['ADMIN']), async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-refund:${audit.actorUserId}`, 30, 15);
    const code = orderCodeSchema.safeParse(context.req.param('code'));
    if (!code.success) throw new ApiError(400, 'INVALID_QUERY', 'Mã đơn không hợp lệ');
    const body = await parseReasonBody(context.req.raw, refundBodySchema);
    return success(context, await adminRefundPaidOrder(context.env.DB, code.data, body.reason, body.refundReference, audit));
  });
}
