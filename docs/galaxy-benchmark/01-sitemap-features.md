# 01. Sitemap & Danh mục Tính năng Thực tế (`galaxycine.vn`)

> Nguồn quét: trực tiếp DOM & điều hướng trên `https://www.galaxycine.vn/` (Desktop `1440x900` + Mobile `390x844`, 0 trang bị chặn).

---

## 1. Cấu trúc Header & Navigation

### A. Desktop (`1440x900`)
- **Cụm trái**:
  - Logo `Galaxy Cinema` -> `/`
  - Nút CTA ảnh hình cuống vé `★ Mua Vé` -> `/booking/`
- **Thanh menu chính (7 mục cấp 1)**:
  1. **`Phim`** (Mega Menu 3 tầng khi hover, mỗi tầng có link tiêu đề + 4 thẻ phim ngang xem nhanh):
     - `Phim đang chiếu` -> `/phim-dang-chieu/`
     - `Phim sắp chiếu` -> `/phim-sap-chieu/`
     - `Phim IMAX` -> `/phim-imax/`
  2. **`CineTag#`** (Dropdown 4 mục merch/quà tặng phim):
     - `Movie-verse` -> `/product-category/movie-verse/`
     - `Fan Wibu` -> `/product-category/fan-wibu/`
     - `Inner Child` -> `/product-category/inner-child/`
     - `Hè Đa Sắc` -> `/product-category/he-da-sac/`
  3. **`Góc Điện Ảnh`** (Dropdown 5 mục):
     - `Thể Loại Phim` -> `/dien-anh/`
     - `Diễn Viên` -> `/dien-vien/`
     - `Đạo Diễn` -> `/dao-dien/`
     - `Bình Luận Phim` -> `/binh-luan-phim/`
     - `Blog Điện Ảnh` -> `/movie-blog/`
  4. **`Sự Kiện`** (Dropdown 2 mục):
     - `Ưu đãi` -> `/khuyen-mai/`
     - `Phim Hay Tháng` -> `/phim-hay/`
  5. **`Rạp/Giá Vé`** (Mega Menu 2 cột theo vùng miền):
     - Cột trái: 7 nhóm vùng kèm số lượng rạp (`TP. Hồ Chí Minh (13)`, `Miền Trung (8)`, `Mê Kông (4)`, `Hà Nội (3)`, `Miền Nam (2)`, `Hải Phòng (1)`, `Quảng Ninh (1)`).
     - Cột phải: danh sách rạp tương ứng của vùng đang chọn (`/rap-gia-ve/<slug>/`).
  6. **`Rạp Đặc Biệt`** -> `/rap-gia-ve/premium-hall/` (link trực tiếp)
  7. **`U22 / CineG`** (badge icon) -> `/u22/` (link trực tiếp)
- **Cụm phải**:
  - **Tìm kiếm (`a[title="Tìm kiếm"]`)**: không mở modal toàn màn hình; bấm sẽ bung thanh `<input placeholder="Tìm kiếm...">` nổi inline bên dưới cụm phải (`w-56`, mở rộng tới `500px` khi focus, nhấn Enter để tìm).
  - **`Đăng Nhập`**: mở Auth Modal (`Đăng nhập` / `Đăng ký` / `Quên mật khẩu`).
  - **Badge `THAM GIA G-STAR`**: dẫn tới chính sách/đăng ký thành viên.

### B. Mobile (`390x844`)
- **Top bar**: Logo + nút `Mua Vé` + nút `Đăng Nhập` (nằm trực tiếp trên header) + nút Hamburger (`Toggle navigation`).
- **Mobile Drawer (trượt từ cạnh phải, rộng `287px`)**: chứa ô tìm kiếm, nút `Mua Vé`, badge `G-Star`, toàn bộ 7 nhóm menu cấp 1–2 (gồm đủ 32 rạp chia 7 vùng) và badge `U22`.

---

## 2. Cấu trúc Footer (3 Tầng)

1. **Tầng 1 (4 cột)**:
   - `GIỚI THIỆU`: Về Chúng Tôi (`/ve-chung-toi/`), Thoả Thuận Sử Dụng (`/thoa-thuan-su-dung/`), Quy Chế Hoạt Động (`/quy-che-hoat-dong/`), Chính Sách Bảo Mật (`/chinh-sach-bao-mat/`).
   - `GÓC ĐIỆN ẢNH`: Thể Loại Phim (`/dien-anh/`), Bình Luận Phim (`/binh-luan-phim/`), Blog Điện Ảnh (`/movie-blog/`), Phim Hay Tháng (`/phim-hay/`), Phim IMAX (`/phim-imax/`).
   - `HỖ TRỢ`: Góp Ý (`/gop-y/`), Sale & Services (`/sale-and-service/`), Rạp / Giá Vé (`/rap-gia-ve/`), Tuyển Dụng (link ngoài), FAQ (`/hoi-dap/`).
   - **Thương hiệu & Tin cậy**: Logo trắng, Facebook / YouTube / Instagram, dấu chứng nhận **Bộ Công Thương**.
2. **Tầng 2 (`HỆ THỐNG RẠP` — 32 rạp thuộc 7 khu vực)**:
   - `TP. Hồ Chí Minh` (13 rạp: CineX Sala, CineO An Lạc, CineO Quang Trung, Cine+ Parc Mall, Cine+ Phan Huy Ích, Kinh Dương Vương, Tân Bình, Trung Chánh, Nguyễn Văn Quá, Nguyễn Du, Trường Chinh, Linh Trung, Huỳnh Tấn Phát).
   - `Miền Trung` (8 rạp), `Mê Kông` (4 rạp), `Hà Nội` (3 rạp), `Miền Nam` (2 rạp), `Hải Phòng` (1 rạp), `Quảng Ninh` (1 rạp).
3. **Tầng 3 (Pháp lý)**: Tên công ty `CÔNG TY CỔ PHẦN PHIM THIÊN NGÂN`, MST `0101595681`, địa chỉ, ĐT `028 3933 3303`, Hotline `1900 2224 (9:00 - 22:00)`, email `hotro@galaxystudio.vn`.

---

## 3. Bản đồ các Nhóm Trang Trọng Yếu

| Nhóm trang | URL mẫu trên Galaxy thật | Tính năng cốt lõi |
|---|---|---|
| Trang chủ | `/` | Hero Carousel, QuickBookingBar (chỉ `>= 1200px`), Phim 3 tab + lọc vùng, Góc điện ảnh, Tin khuyến mãi, App Download, SEO About |
| Danh sách phim | `/phim-dang-chieu/`, `/phim-sap-chieu/`, `/phim-imax/` | Lọc theo tab, độ tuổi, vùng miền, xem trailer modal |
| Chi tiết phim & Lịch chiếu | `/dat-ve/<slug>/` | Backdrop đen + Play Trailer, Poster overlap `-64px`, metadata đầy đủ, bộ chọn lịch chiếu theo Ngày/Tỉnh/Rạp/Định dạng phòng, sidebar Phim đang chiếu |
| Rạp & Giá vé | `/rap-gia-ve/<slug>/`, `/rap-gia-ve/premium-hall/` | Gallery ảnh rạp, chuyển nhanh Tỉnh/Rạp, lịch chiếu theo ngày, bảng giá vé (dạng ảnh chuẩn), địa chỉ & Google Maps iframe |
| Góc điện ảnh | `/dien-anh/`, `/dien-vien/`, `/dao-dien/`, `/binh-luan-phim/`, `/movie-blog/` | Danh mục thể loại, hồ sơ diễn viên/đạo diễn, bài review & blog kèm sidebar Mua Vé Nhanh |
| Sự kiện & Ưu đãi | `/khuyen-mai/`, `/phim-hay/`, `/u22/` | Khuyến mãi đối tác, Phim hay tháng, trang thể lệ U22/CineG |
| Thành viên & Hỗ trợ | `/tai-khoan/#policy!the-le`, `#policy!quyen-loi`, `#policy!huong-dan`, `/hoi-dap/` | Thể lệ G-Star, bảng quyền lợi 3 hạng, hướng dẫn tích/đổi Stars, FAQ |
| Đặt vé trực tuyến | `/booking/` | Stepper 5 bước: Chọn phim/Rạp/Suất -> Chọn ghế (yêu cầu đăng nhập) -> Chọn thức ăn -> Thanh toán -> Xác nhận |
