export interface PremiumHallItem {
  id: string;
  cinemaSlug: string;
  name: string;
  address: string;
  badges: string[];
  highlight: string;
  themeClass: string;
}

export const PREMIUM_HALLS: PremiumHallItem[] = [
  {
    id: 'hall-sala',
    cinemaSlug: 'galaxy-sala',
    name: 'Galaxy CineX — Sala',
    address: 'Tầng 3, TTTM Thiso Mall Sala, 10 Mai Chí Thọ, TP. Thủ Đức, TP.HCM',
    badges: ['IMAX Laser', 'Dolby Atmos', 'VIP Lagom'],
    highlight: 'Phòng chiếu IMAX Laser chuẩn Hollywood với độ tương phản cực cao cùng không gian VIP Lagom riêng biệt.',
    themeClass: 'from-[#034EA2] via-[#092b5e] to-[#0b1324]',
  },
  {
    id: 'hall-ha-dong',
    cinemaSlug: 'galaxy-aeon-ha-dong',
    name: 'Galaxy Aeon Mall Hà Đông',
    address: 'Tầng 3 & 4, TTTM AEON MALL Hà Đông, Dương Nội, Hà Đông, Hà Nội',
    badges: ['IMAX', '4DX', 'Dolby Vision'],
    highlight: 'Cụm rạp quy mô lớn phía Tây Hà Nội trang bị màn hình cong IMAX và phòng chiếu 4DX đa giác quan sống động.',
    themeClass: 'from-[#1a1f36] via-[#034EA2] to-[#0f172a]',
  },
  {
    id: 'hall-ha-long',
    cinemaSlug: 'galaxy-ha-long',
    name: 'Galaxy Cine+ — Hạ Long',
    address: 'Tầng 3, TTTM Vincom Plaza Hạ Long, Khu Cột Đồng Hồ, TP. Hạ Long, Quảng Ninh',
    badges: ['Dolby Atmos', 'VIP'],
    highlight: 'Trải nghiệm điện ảnh cao cấp chuẩn Dolby Vision + Atmos với âm thanh vòm 360° và ghế da ngả lưng êm ái.',
    themeClass: 'from-[#0f172a] via-[#1e3a5f] to-[#b85a0b]',
  },
  {
    id: 'hall-nguyen-du',
    cinemaSlug: 'galaxy-nguyen-du',
    name: 'Galaxy Nguyễn Du',
    address: '116 Nguyễn Du, Quận 1, TP.HCM',
    badges: ['IMAX', '4DX', 'Sweetbox'],
    highlight: 'Cụm rạp trung tâm Quận 1 nâng cấp phòng chiếu IMAX, ghế chuyển động 4DX và hàng ghế đôi Sweetbox rộng rãi.',
    themeClass: 'from-[#0b1324] via-[#034EA2] to-[#f58020]/80',
  },
  {
    id: 'hall-trang-thi',
    cinemaSlug: 'galaxy-trang-thi',
    name: 'Galaxy Tràng Thi',
    address: '10B Tràng Thi, Hoàn Kiếm, Hà Nội',
    badges: ['Dolby Atmos', 'VIP'],
    highlight: 'Không gian điện ảnh sang trọng ngay trung tâm phố cổ Hà Nội với phòng chiếu Dolby Atmos cách âm chuẩn mực.',
    themeClass: 'from-[#1e293b] via-[#334155] to-[#034EA2]',
  },
  {
    id: 'hall-da-nang',
    cinemaSlug: 'galaxy-da-nang',
    name: 'Galaxy Đà Nẵng',
    address: 'Tầng 3 Coopmart, 478 Điện Biên Phủ, Thanh Khê, Đà Nẵng',
    badges: ['IMAX Laser', 'Dolby Atmos'],
    highlight: 'Điểm hẹn điện ảnh hiện đại khu vực Miền Trung với hệ thống chiếu Laser sắc nét và âm thanh vòm chuẩn rạp.',
    themeClass: 'from-[#034EA2] via-[#1e293b] to-[#111827]',
  },
];
