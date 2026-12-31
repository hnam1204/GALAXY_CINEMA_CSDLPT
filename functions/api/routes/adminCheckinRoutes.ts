import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { verifyTicketQr } from '../lib/qrSigner';
import { ApiError, success } from '../lib/response';
import { getCheckinWindowStatus } from '../lib/time';
import { requireAuth, requireRole } from '../middleware/auth';
import { buildAuditLogStatement } from '../repositories/auditLogRepository';
import { findBookingForCheckin, markBookingCheckedIn } from '../repositories/adminCheckinRepository';
import { checkinSchema, getAuditActorMeta, parseJson } from './adminRouteShared';

export function registerAdminCheckinRoutes(app: Hono<AppEnv>) {
  app.post('/admin/checkin', requireAuth, requireRole(['ADMIN', 'STAFF']), async (context) => {
    const input = await parseJson(context.req.raw, checkinSchema);
    const staff = context.get('user');
    if (!staff) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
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
    const checkedInAt = await markBookingCheckedIn(context.env.DB, booking.id, staff.id, manual ? input.reason! : null);
    if (!checkedInAt) throw new ApiError(409, 'ALREADY_CHECKED_IN', 'Vé vừa được nhân viên khác soát');
    if (manual) {
      await buildAuditLogStatement(context.env.DB, {
        ...getAuditActorMeta(context),
        action: 'MANUAL_CHECKIN',
        targetType: 'booking',
        targetId: booking.bookingCode,
        before: { checkedInAt: null, status: booking.status },
        after: { checkedInAt, reason: input.reason! },
      }).run();
    }
    return success(context, { ...booking, checkedInAt });
  });
}
