export interface PremiumHallItem {
  id: string;
  cinemaSlug: string;
  name: string;
  address: string;
  badges: string[];
  highlight: string;
}

export const PREMIUM_HALLS: PremiumHallItem[] = [
  {
    id: 'hall-sala',
    cinemaSlug: 'galaxy-sala',
    name: 'Galaxy CineX — Sala',
    address: 'Tầng 3 Thiso Mall Sala, 10 Mai Chí Thọ, TP. Thủ Đức, TP.HCM',
    badges: ['IMAX LASER', 'DOLBY ATMOS', 'VIP LAGOM'],
    highlight: 'Phòng chiếu IMAX Laser chuẩn Hollywood đầu tiên cùng không gian VIP Lagom & Laurus riêng biệt.',
  },
  {
    id: 'hall-ha-dong',
    cinemaSlug: 'galaxy-aeon-ha-dong',
    name: 'Galaxy Aeon Mall Hà Đông',
    address: 'Tầng 3 & 4 Aeon Mall Hà Đông, Dương Nội, Hà Đông, Hà Nội',
    badges: ['IMAX', 'DOLBY VISION'],
    highlight: 'Cụm rạp quy mô lớn phía Tây Hà Nội trang bị màn hình cong cực đại và hệ thống âm thanh vòm sống động.',
  },
  {
    id: 'hall-ha-long',
    cinemaSlug: 'galaxy-ha-long',
    name: 'Galaxy Cine+ — Hạ Long',
    address: 'Tầng 2 TTTM Vincom Plaza Hạ Long, TP. Hạ Long, Quảng Ninh',
    badges: ['DOLBY ATMOS', 'VIP'],
    highlight: 'Trải nghiệm điện ảnh cao cấp chuẩn Dolby Vision + Atmos với ghế da ngả lưng êm ái.',
  },
  {
    id: 'hall-nguyen-du',
    cinemaSlug: 'galaxy-nguyen-du',
    name: 'Galaxy Nguyễn Du',
    address: '116 Nguyễn Du, Quận 1, TP.HCM',
    badges: ['IMAX', 'SWEETBOX'],
    highlight: 'Cụm rạp biểu tượng trung tâm Quận 1, nâng cấp màn chiếu sắc nét và hàng ghế đôi Sweetbox rộng rãi.',
  },
  {
    id: 'hall-trang-thi',
    cinemaSlug: 'galaxy-trang-thi',
    name: 'Galaxy Tràng Thi',
    address: '10B Tràng Thi, Hoàn Kiếm, Hà Nội',
    badges: ['DOLBY ATMOS', 'VIP'],
    highlight: 'Không gian điện ảnh sang trọng ngay trung tâm phố cổ Hà Nội với phòng chiếu VIP cách âm chuẩn mực.',
  },
  {
    id: 'hall-da-nang',
    cinemaSlug: 'galaxy-da-nang',
    name: 'Galaxy Đà Nẵng',
    address: 'Tầng 3 Coopmart, 478 Điện Biên Phủ, Thanh Khê, Đà Nẵng',
    badges: ['IMAX', 'DOLBY'],
    highlight: 'Điểm hẹn điện ảnh hiện đại khu vực Miền Trung với công nghệ trình chiếu sắc nét đa định dạng.',
  },
];
