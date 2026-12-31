export type FaqCategoryId = 'all' | 'booking' | 'loyalty' | 'u22' | 'policy';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  question: string;
  answer: string;
}

export interface PolicySection {
  id: string;
  title: string;
  content: string;
}

export const FAQ_CATEGORIES: { id: FaqCategoryId; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'booking', label: 'Đặt vé & VietQR' },
  { id: 'loyalty', label: 'Thành viên & Stars' },
  { id: 'u22', label: 'U22 & Soát vé QR' },
  { id: 'policy', label: 'Quy chế & Bảo mật' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'bk-1',
    category: 'booking',
    question: 'Thời gian giữ ghế khi đặt vé trực tuyến là bao lâu?',
    answer: 'Hệ thống giữ ghế tự động trong 8 phút sau khi bạn chọn ghế và nhấn Tiếp tục. Nếu quá thời gian mà chưa hoàn tất thanh toán VietQR, ghế sẽ tự động mở lại cho khách khác.',
  },
  {
    id: 'bk-2',
    category: 'booking',
    question: 'Thanh toán Chuyển Khoản Ngân Hàng (VietQR SePay) xác nhận trong bao lâu?',
    answer: 'Khi bạn quét mã VietQR và giữ nguyên nội dung chuyển khoản (mã GLXxxxxxx), hệ thống tự động đối soát qua webhook SePay và phát hành mã QR vé trong 3–10 giây.',
  },
  {
    id: 'bk-3',
    category: 'booking',
    question: 'Vé đã thanh toán thành công có thể hủy hoặc đổi suất không?',
    answer: 'Theo quy định rạp, vé đã thanh toán thành công (trạng thái PAID) không hỗ trợ hủy, đổi suất hoặc hoàn tiền. Bạn nên kiểm tra kỹ phim, rạp, ngày giờ và vị trí ghế trước khi chuyển khoản.',
  },
  {
    id: 'ly-1',
    category: 'loyalty',
    question: 'Các hạng thành viên Star / G-Star / X-Star được tính như thế nào?',
    answer: 'Xếp hạng dựa trên tổng chi tiêu VND trong năm dương lịch hiện tại (UTC+7): dưới 2.000.000đ đạt hạng Star (tích 3%), từ 2.000.000đ đến dưới 4.000.000đ đạt G-Star (tích 5%), từ 4.000.000đ trở lên đạt X-Star (tích 7%).',
  },
  {
    id: 'ly-2',
    category: 'loyalty',
    question: 'Quy đổi điểm Stars và thời hạn sử dụng điểm là gì?',
    answer: '1 Star tương đương 1.000đ. Bạn có thể đổi từ 20 đến 100 Stars cho mỗi giao dịch thanh toán vé trực tuyến (phần thanh toán cuối cùng tối thiểu 10.000đ). Toàn bộ điểm Stars tích lũy trong năm có hạn sử dụng đến 23:59 ngày 31/12 cùng năm.',
  },
  {
    id: 'u22-1',
    category: 'u22',
    question: 'Điều kiện mua vé ưu đãi U22 / CineG là gì?',
    answer: 'Khách hàng từ 22 tuổi trở xuống (Combo U22 từ 13–22 tuổi) xuất trình Thẻ HSSV hoặc CCCD tại quầy, tối đa 1 vé/thẻ, không cộng dồn khuyến mãi khác.',
  },
  {
    id: 'u22-2',
    category: 'u22',
    question: 'Tôi cần chuẩn bị gì khi vào rạp soát vé QR?',
    answer: 'Vui lòng có mặt trước giờ chiếu ít nhất 30 phút và xuất trình mã QR vé trong mục Tài khoản -> Lịch sử đặt vé để nhân viên quét check-in trực tiếp tại cổng soát vé.',
  },
  {
    id: 'pol-1',
    category: 'policy',
    question: 'Thông tin cá nhân và số điện thoại của tôi được bảo vệ như thế nào?',
    answer: 'Mật khẩu được băm bằng PBKDF2-SHA256 100.000 vòng, phiên đăng nhập lưu bằng HttpOnly Cookie an toàn, mỗi số điện thoại gắn duy nhất với 1 tài khoản thành viên.',
  },
];

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: 'gioi-thieu',
    title: 'Về Chúng Tôi',
    content: 'CINEMAVERSE vận hành hệ thống rạp chiếu phim tiêu chuẩn Hollywood với công nghệ IMAX, Dolby Atmos, 4DX, phòng chiếu đặc biệt và dịch vụ đặt vé trực tuyến nhanh chóng.',
  },
  {
    id: 'thoa-thuan',
    title: 'Thỏa Thuận Sử Dụng',
    content: 'Khi đăng ký tài khoản và đặt vé trực tuyến, khách hàng cam kết cung cấp thông tin chính xác (họ tên, email, số điện thoại, ngày sinh) và tuân thủ quy định độ tuổi phim (P, K, T13, T16, T18).',
  },
  {
    id: 'quy-che',
    title: 'Quy Chế Hoạt Động',
    content: 'Mọi giao dịch đặt vé chỉ hoàn tất khi hệ thống nhận đủ số tiền thanh toán đúng nội dung chuyển khoản và phát hành mã QR hợp lệ có chữ ký điện tử HMAC.',
  },
  {
    id: 'bao-mat',
    title: 'Chính Sách Bảo Mật',
    content: 'Chúng tôi chỉ thu thập dữ liệu cần thiết để phát hành vé, tích điểm thành viên và hỗ trợ đối soát giao dịch; tuyệt đối không chia sẻ dữ liệu cá nhân cho bên thứ ba trái phép.',
  },
];
