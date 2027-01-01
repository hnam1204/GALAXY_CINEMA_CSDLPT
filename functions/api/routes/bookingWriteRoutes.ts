import type { Hono } from 'hono';
import { hasIncompleteSweetboxPair } from '../../../src/shared/lib/seatRules';
import { calculateBookingQuote } from '../lib/bookingPricing';
import { queryFirst, type AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { ApiError, success } from '../lib/response';
import { assertSeatCodesExist } from '../lib/seatValidation';
import { requireAuth, requireMemberOnly } from '../middleware/auth';
import { adminCancelPendingOrder } from '../repositories/adminOrderDetailRepository';
import { cancelPendingBooking } from '../repositories/bookingLifecycleRepository';
import { getAuditActorMeta } from './adminRouteShared';
import {
  assertVoucherNotUsedByUser,
  assertBookableShowtime,
  createPendingBookingAtomic,
  findVoucherByCode,
  loadActiveCombos,
} from '../repositories/bookingRepository';
import { getShowtimeSeatMap } from '../repositories/seatHoldRepository';
import { getAvailableStarsBalance } from '../repositories/userRepository';
import {
  assertBookingCancelAccess,
  createBookingSchema,
  generateBookingCode,
  parseJson,
  paymentDetails,
  type QuoteInput,
  quoteSchema,
} from './bookingRouteShared';

async function buildQuote(db: D1Database, userId: string, input: QuoteInput) {
  const seats = [...new Set(input.seats)];
  if (hasIncompleteSweetboxPair(seats)) {
    throw new ApiError(400, 'INVALID_SWEETBOX_PAIR', 'Sweetbox phải chọn đủ cặp 2 ghế liền nhau');
  }
  const prices = await assertBookableShowtime(db, input.showtimeId);
  const seatMap = await getShowtimeSeatMap(db, input.showtimeId);
  if (!seatMap) throw new ApiError(404, 'SHOWTIME_NOT_FOUND', 'Không tìm thấy suất chiếu');
  assertSeatCodesExist(seatMap.rows, seatMap.cols, seats);
  const disabledSet = new Set(seatMap.disabledSeats);
  if (seats.some((s) => disabledSet.has(s))) throw new ApiError(400, 'SEAT_DISABLED', 'Ghế bạn chọn đang tạm khóa bảo trì');
  const [comboCatalog, voucher, balance] = await Promise.all([
    loadActiveCombos(db),
    input.voucherCode ? findVoucherByCode(db, input.voucherCode) : Promise.resolve(null),
    getAvailableStarsBalance(db, userId),
  ]);
  if (voucher?.owner_user_id && voucher.owner_user_id !== userId) {
    throw new ApiError(403, 'VOUCHER_NOT_OWNED', 'Mã ưu đãi này thuộc tài khoản khác');
  }
  if (input.voucherCode) await assertVoucherNotUsedByUser(db, userId, input.voucherCode);
  return calculateBookingQuote({
    seats,
    seatPrices: { ...prices, seatConfig: seatMap.seatConfig },
    requestedCombos: input.combos,
    comboCatalog,
    voucher,
    voucherRequested: Boolean(input.voucherCode),
    useStars: input.useStars,
    availableStars: balance,
    isAuthenticated: true,
  });
}

export function registerBookingWriteRoutes(app: Hono<AppEnv>) {
  app.post('/bookings/quote', requireAuth, requireMemberOnly, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    return success(context, await buildQuote(context.env.DB, user.id, await parseJson(context.req.raw, quoteSchema)));
  });

  app.post('/bookings', requireAuth, requireMemberOnly, async (context) => {
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    const input = await parseJson(context.req.raw, createBookingSchema);
    if (input.paymentMethod !== 'sepay') {
      throw new ApiError(400, 'UNSUPPORTED_PAYMENT_METHOD', 'Hiện chỉ hỗ trợ thanh toán VietQR SePay');
    }
    await enforceAuthRateLimit(context.env.DB, `booking:${user.id}`, 15);
    const quote = await buildQuote(context.env.DB, user.id, input);
    const bookingCode = generateBookingCode();
    const payment = paymentDetails(context.env, bookingCode, quote.totalAmount);
    const { expiresAt } = await createPendingBookingAtomic(context.env.DB, {
      id: crypto.randomUUID(), bookingCode, userId: user.id, showtimeId: input.showtimeId,
      holdToken: input.holdToken, paymentMethod: input.paymentMethod, quote,
    });
    return success(context, {
      bookingCode, status: 'PENDING', totalAmount: quote.totalAmount, expiresAt,
      payment,
    }, undefined, 201);
  });

  app.post('/bookings/:code/cancel', requireAuth, async (context) => {
    const row = await queryFirst<{ id: string; booking_code: string; user_id: string | null; status: string }>(
      context.env.DB, 'SELECT id, booking_code, user_id, status FROM bookings WHERE booking_code = ? LIMIT 1', context.req.param('code'),
    );
    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt vé');
    const user = context.get('user');
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    assertBookingCancelAccess(row.user_id, user);
    if (row.status !== 'PENDING') throw new ApiError(409, 'BOOKING_NOT_PENDING', 'Chỉ có thể hủy đơn đang chờ thanh toán');
    if (user.role === 'ADMIN' && row.user_id !== user.id) {
      await enforceAuthRateLimit(context.env.DB, `admin-cancel:${user.id}`, 30, 15);
      return success(context, await adminCancelPendingOrder(context.env.DB, row.booking_code, 'Admin hủy qua endpoint đơn hàng', getAuditActorMeta(context)));
    }
    await cancelPendingBooking(context.env.DB, row.id);
    return success(context, { bookingCode: row.booking_code, status: 'CANCELLED' });
  });
}
