export interface U22Offer {
  id: string;
  title: string;
  price: string;
  detail: string;
  badge: string;
}

export const U22_OFFERS: U22Offer[] = [
  {
    id: 'ticket-2d',
    title: 'Vé Xem Phim 2D U22',
    price: 'Từ 45.000 đ',
    detail: 'Áp dụng cho thành viên từ 22 tuổi trở xuống vào các suất chiếu 2D tiêu chuẩn.',
    badge: 'PHỔ BIẾN',
  },
  {
    id: 'combo-1',
    title: 'Combo 1 U22 CineG',
    price: 'Từ 49.000 đ',
    detail: '1 Bắp ngọt vừa + 1 Nước ngọt vừa dành riêng cho học sinh, sinh viên (13–22 tuổi).',
    badge: 'TIẾT KIỆM',
  },
  {
    id: 'combo-2',
    title: 'Combo 2 U22 CineG',
    price: 'Từ 59.000 đ',
    detail: '1 Bắp lớn + 2 Nước ngọt vừa — chia sẻ cùng bạn bè khi xem phim tại rạp.',
    badge: 'BẠN BÈ',
  },
];

export const U22_RULES: string[] = [
  'Đối tượng áp dụng: Thành viên Galaxy Cinema từ 22 tuổi trở xuống (Combo U22 áp dụng độ tuổi từ 13 đến 22 tuổi).',
  'Khách hàng bắt buộc xuất trình Thẻ Học sinh / Sinh viên hoặc CCCD / giấy tờ tùy thân hợp lệ khi mua vé và nhận vé tại quầy.',
  'Mỗi Thẻ HSSV / CCCD chỉ được áp dụng ưu đãi tối đa 01 vé/suất chiếu.',
  'Vé ưu đãi U22 chủ yếu bán trực tiếp tại quầy vé của hệ thống rạp Galaxy Cinema trên toàn quốc.',
  'Giao dịch mua vé U22 vẫn được tích điểm thưởng Stars theo hạng thành viên (tối thiểu 3% trên tổng chi tiêu hợp lệ).',
  'Không áp dụng cộng dồn với các chương trình khuyến mãi, mã giảm giá hoặc ngày lễ Tết đặc biệt (trừ khi có thông báo riêng).',
];
