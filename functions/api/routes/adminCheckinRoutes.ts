import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { verifyTicketQr } from '../lib/qrSigner';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { getCheckinWindowStatus } from '../lib/time';
import { requireAuth, requireRole } from '../middleware/auth';
import { buildConditionalAuditLogStatement } from '../repositories/auditLogRepository';
import { findBookingForCheckin } from '../repositories/adminCheckinRepository';
import { checkinSchema, getAuditActorMeta, parseJson } from './adminRouteShared';

export function registerAdminCheckinRoutes(app: Hono<AppEnv>) {
  app.post('/admin/checkin', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const staff = context.get('user');
    if (!staff) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    await enforceAuthRateLimit(context.env.DB, `admin-checkin:${staff.id}`, 120, 15);
    const input = await parseJson(context.req.raw, checkinSchema);
    let bookingCode = input.bookingCode?.toUpperCase() || '';
    const manual = !input.qrToken;
    if (manual && staff.role === 'STAFF') {
      throw new ApiError(403, 'MANUAL_CHECKIN_ADMIN_ONLY', 'STAFF bắt buộc phải quét mã QR');
    }
    if (input.qrToken) {
      const secret = context.env.JWT_SECRET;
      if (!secret) throw new ApiError(500, 'SERVER_MISCONFIGURED', 'Thiếu JWT_SECRET để xác thực QR');
      const verified = await verifyTicketQr(input.qrToken, secret);
      if (!verified) throw new ApiError(400, 'INVALID_QR', 'Mã QR không hợp lệ hoặc đã bị giả mạo');
      bookingCode = verified.bookingCode;
    } else if (!bookingCode) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Vui lòng cung cấp qrToken hoặc bookingCode');
    } else if (!input.reason || input.reason.length < 5) {
      throw new ApiError(400, 'MANUAL_CHECKIN_REASON_REQUIRED', 'Nhập lý do thủ công tối thiểu 5 ký tự');
    }
    const booking = await findBookingForCheckin(context.env.DB, bookingCode);
    if (!booking) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy vé');
    if (booking.status !== 'PAID') throw new ApiError(400, 'TICKET_NOT_PAID', 'Vé chưa được thanh toán hoặc đã bị hủy/hoàn tiền');
    const window = getCheckinWindowStatus(booking.showDate, booking.showTime);
    if (window === 'TOO_EARLY') throw new ApiError(400, 'CHECKIN_TOO_EARLY', 'Chưa đến giờ soát vé');
    if (window === 'EXPIRED') throw new ApiError(400, 'CHECKIN_EXPIRED', 'Đã quá thời gian soát vé');

    const audit = getAuditActorMeta(context);
    const [updated] = await context.env.DB.batch([
      context.env.DB.prepare(
        `UPDATE bookings SET checked_in_at = datetime('now'), checked_in_by = ?, checkin_note = ?
         WHERE id = ? AND status = 'PAID' AND checked_in_at IS NULL`,
      ).bind(staff.id, manual ? input.reason! : null, booking.id),
      buildConditionalAuditLogStatement(
        context.env.DB,
        {
          ...audit,
          action: manual ? 'MANUAL_CHECKIN' : 'QR_CHECKIN',
          targetType: 'booking',
          targetId: booking.bookingCode,
          before: { checkedInAt: null, status: booking.status },
          after: manual ? { method: 'MANUAL', reason: input.reason! } : { method: 'QR' },
        },
        `EXISTS (SELECT 1 FROM bookings WHERE id = ? AND checked_in_by = ? AND checked_in_at IS NOT NULL)
         AND NOT EXISTS (SELECT 1 FROM audit_logs WHERE action IN ('MANUAL_CHECKIN', 'QR_CHECKIN') AND target_id = ?)`,
        [booking.id, staff.id, booking.bookingCode],
      ),
    ]);
    if (Number(updated.meta.changes ?? 0) !== 1) throw new ApiError(409, 'ALREADY_CHECKED_IN', 'Vé vừa được nhân viên khác soát');
    const checkedRow = await context.env.DB.prepare('SELECT checked_in_at FROM bookings WHERE id = ? LIMIT 1')
      .bind(booking.id).first<{ checked_in_at: string }>();
    const checkedInAt = checkedRow?.checked_in_at ?? new Date().toISOString();
    if (staff.role === 'STAFF') {
      const { totalAmount: _omit, ...staffBooking } = booking;
      return success(context, { ...staffBooking, checkedInAt });
    }
    return success(context, { ...booking, checkedInAt });
  });
}
