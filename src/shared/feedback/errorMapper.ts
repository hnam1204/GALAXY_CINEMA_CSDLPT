import { ApiError } from '@/shared/api/httpClient';

export interface MappedFeedback {
  title: string;
  message: string;
  tone: 'danger' | 'warning' | 'info';
}

const STATUS_VI: Record<string, string> = {
  PAID: 'Đã thanh toán',
  PENDING: 'Chờ thanh toán',
  EXPIRED: 'Đã hết hạn',
  CANCELLED: 'Đã hủy',
  REFUNDED: 'Đã hoàn tiền',
};

const CODE_DEFAULTS: Record<string, MappedFeedback> = {
  UNAUTHORIZED: { title: 'Phiên đăng nhập đã hết hạn', message: 'Vui lòng đăng nhập lại để tiếp tục thao tác của bạn.', tone: 'warning' },
  CSRF_FORBIDDEN: { title: 'Phiên bảo mật cần làm mới', message: 'Yêu cầu không vượt qua kiểm tra bảo mật. Vui lòng tải lại trang và thử lại.', tone: 'warning' },
  SEAT_HOLD_EXPIRED: { title: 'Phiên giữ ghế đã hết hạn', message: 'Thời gian giữ ghế đã kết thúc. Vui lòng chọn lại ghế trên sơ đồ.', tone: 'warning' },
  ACTIVE_PENDING_BOOKING: { title: 'Bạn đang có đơn chờ thanh toán', message: 'Mỗi tài khoản chỉ giữ 1 đơn chờ thanh toán tại một thời điểm.', tone: 'warning' },
  PHONE_EXISTS: { title: 'Số điện thoại đã tồn tại', message: 'Số điện thoại này đã được đăng ký cho tài khoản khác.', tone: 'warning' },
  EMAIL_EXISTS: { title: 'Email đã được đăng ký', message: 'Địa chỉ email này đã tồn tại trên hệ thống. Vui lòng đăng nhập hoặc dùng email khác.', tone: 'warning' },
  INVALID_CURRENT_PASSWORD: { title: 'Mật khẩu hiện tại không đúng', message: 'Mật khẩu hiện tại bạn nhập chưa chính xác. Vui lòng kiểm tra lại.', tone: 'danger' },
  VOUCHER_NOT_OWNED: { title: 'Không thể áp dụng mã ưu đãi', message: 'Mã ưu đãi cá nhân này thuộc tài khoản khác.', tone: 'warning' },
  INSUFFICIENT_STARS: { title: 'Không đủ điểm Stars', message: 'Số dư Stars khả dụng của bạn chưa đủ để thực hiện giao dịch này.', tone: 'warning' },
  NETWORK_ERROR: { title: 'Mất kết nối mạng', message: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra đường truyền và thử lại.', tone: 'warning' },
};

export function formatBookingStatusVi(status?: string | null): string {
  if (!status) return 'Không xác định';
  return STATUS_VI[status.toUpperCase()] || 'Không còn hiệu lực';
}

function formatRetryWait(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'ít phút';
  return seconds < 60 ? `${seconds} giây` : `${Math.ceil(seconds / 60)} phút`;
}

function sanitizeMessage(raw: string | undefined, fallback: string): string {
  if (!raw || /SQLITE_|SyntaxError|TypeError|Failed to fetch|Internal Server Error|Bad Gateway/i.test(raw)) {
    return fallback;
  }
  return raw;
}

export function mapApiErrorToFeedback(error: unknown): MappedFeedback {
  if (!(error instanceof ApiError)) {
    return {
      title: 'Đã xảy ra sự cố',
      message: error instanceof Error ? sanitizeMessage(error.message, 'Vui lòng thử lại sau.') : 'Vui lòng thử lại sau.',
      tone: 'danger',
    };
  }
  if (error.code === 'RATE_LIMITED' || error.status === 429) {
    return {
      title: 'Thao tác quá nhanh',
      message: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${formatRetryWait(error.retryAfterSeconds)}.`,
      tone: 'warning',
    };
  }
  if (error.status === 401) return CODE_DEFAULTS.UNAUTHORIZED;
  if (error.status === 0) return CODE_DEFAULTS.NETWORK_ERROR;
  if (CODE_DEFAULTS[error.code]) return CODE_DEFAULTS[error.code];
  if (error.code === 'FORBIDDEN' || error.status === 403) {
    return { title: 'Không có quyền thực hiện', message: sanitizeMessage(error.message, 'Tài khoản không có quyền thực hiện thao tác này.'), tone: 'danger' };
  }
  if (error.code === 'SEAT_UNAVAILABLE') {
    return { title: 'Ghế vừa được khách khác chọn', message: sanitizeMessage(error.message, 'Một hoặc nhiều ghế bạn chọn đã có người giữ trước. Vui lòng chọn ghế khác.'), tone: 'warning' };
  }
  if (error.code === 'SHOWTIME_CLOSED' || error.code === 'MOVIE_NOT_SHOWING') {
    return { title: 'Suất chiếu đã đóng bán', message: sanitizeMessage(error.message, 'Suất chiếu này đã ngừng nhận đặt vé trực tuyến. Vui lòng chọn suất chiếu khác.'), tone: 'warning' };
  }
  if (error.code === 'ALREADY_CHECKED_IN') {
    return { title: 'Vé đã được soát trước đó', message: sanitizeMessage(error.message, 'Mã vé này đã được sử dụng để vào rạp trước đó.'), tone: 'warning' };
  }
  return {
    title: 'Không thể hoàn tất yêu cầu',
    message: sanitizeMessage(error.message, 'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau.'),
    tone: 'danger',
  };
}
