# 03. Layout Blueprint & Hành vi từng Trang Trọng Yếu (`galaxycine.vn`)

---

## 1. Header & Footer
- **Desktop (`1440x900`)**:
  - `Header` không dính (`position: static`), cao `114px`, không bóng đổ.
  - Hover `Phim` mở Mega Menu 3 tầng (Đang chiếu / Sắp chiếu / IMAX), mỗi tầng 4 thẻ phim ngang.
  - Hover `Rạp/Giá Vé` mở Mega Menu 2 cột (trái: 7 vùng kèm số lượng rạp; phải: danh sách rạp).
  - Click icon Kính lúp mở ô tìm kiếm inline nổi (`w-56 -> 500px` khi focus), nhấn Enter chuyển trang kết quả.
- **Mobile (`390x844`)**:
  - Top bar cao `80px` giữ sẵn 4 nút: Logo, `Mua Vé`, `Đăng Nhập`, Hamburger.
  - Drawer mở từ **cạnh phải** (rộng `287px`) trên nền backdrop tối `60%`, có ô tìm kiếm và cây menu sổ dọc đầy đủ 7 mục.
- **Footer**: 3 tầng cố định nền `#333333` (4 cột link + Bộ Công Thương -> Danh bạ 32 rạp chia 7 khu vực -> Pháp lý Thiên Ngân).

---

## 2. Trang Chủ (`/`)
Thứ tự từ trên xuống dưới:
1. **Hero Banner Carousel**: Banner ngang `react-slick` trượt ngang vô tận, lộ mép 2 slide trái/phải, mũi tên tròn hai bên + chấm phân trang giữa dưới.
2. **QuickBookingBar**: Chỉ hiện ở `>= 1200px`, nổi chồng lên mép dưới Hero (`11 cột` cho 4 bước khóa nối tiếp `1 Chọn Phim -> 2 Chọn Rạp -> 3 Chọn Ngày -> 4 Chọn Suất` + nút `Mua vé nhanh`).
3. **Danh mục Phim (`| PHIM`)**:
   - Thanh tiêu đề: gạch dọc xanh + `PHIM` + 3 tab (`Đang chiếu`, `Sắp chiếu`, `Phim IMAX`) + nút lọc khu vực `Toàn quốc`.
   - Lưới 4 cột x 2 hàng (8 phim) trên Desktop, 2 cột trên Mobile. Dưới cùng có nút outline `Xem thêm >`.
4. **Góc Điện Ảnh (`| GÓC ĐIỆN ẢNH`)**: 2 tab (`Bình luận phim` / `Blog điện ảnh`), bố cục 2 cột bất đối xứng 50/50 (trái 1 bài lớn, phải 3 bài nhỏ xếp dọc) kèm nút `Thích` & lượt xem.
5. **Tin Khuyến Mãi (`| TIN KHUYẾN MÃI`)**: Hàng ngang 4 card banner khuyến mãi.
6. **App Download Banner**: Nền xanh navy họa tiết, khung iPhone trượt ảnh ứng dụng bên trái, QR tải app + App Store / Google Play bên phải.
7. **Khối SEO Giới thiệu (`| TRANG CHỦ`)**: Văn bản tổng quan hệ thống rạp & phòng chiếu đặc biệt (`IMAX Laser`, `Dolby Atmos`, `Lagom`, `Romántico`, `Laurus`, `Cine de Kids`).

---

## 3. Trang Chi Tiết Phim (`/dat-ve/<slug>/`)
1. **Top Backdrop**: Khối nền đen full-width cao `500px`, ảnh nền ở giữa, nút Play tròn `64x64px` giữa ảnh mở **Trailer Modal** (iframe chỉ mount sau khi click).
2. **Thân trang 2 cột (Desktop)**:
   - **Cột trái (~70%)**:
     - Header phim: Poster `281×400px` đẩy lên đè vào backdrop `-64px`; bên phải là Breadcrumb, `<h1>` + badge độ tuổi (`T13`/`T16`/`T18`), thời lượng, ngày chiếu, sao đánh giá + số lượt vote, metadata (`Quốc gia`, `Nhà sản xuất`, `Thể loại`, `Đạo diễn`, `Diễn viên`).
     - `| Nội Dung Phim`: đoạn mô tả nội dung.
     - `| Lịch Chiếu`: dải chọn ngày ngang (`80×65px`, active `#034EA2`) + 2 dropdown (`Toàn quốc`, `Tất cả rạp`) -> danh sách từng rạp, bên trong chia theo từng định dạng phòng chiếu (`2D Phụ Đề`, `VIP – LAURUS`, `DOLBY VISION + ATMOS`, `Cine de Kids`) kèm các nút giờ chiếu `102×38px`.
     - `| Diễn Viên` & `| Bài Viết Liên Quan`.
   - **Cột phải (~30%)**: Sidebar `| PHIM ĐANG CHIẾU` gồm các thẻ phim xếp dọc + nút `Xem thêm`.

---

## 4. Trang Rạp & Giá Vé (`/rap-gia-ve/<slug>/`)
1. **Banner Gallery Rạp**: Carousel nhiều ảnh không gian sảnh & phòng chiếu (`1440 × 493px`).
2. **Thông tin & Chuyển nhanh Rạp**: Breadcrumb, `<h1>` tên rạp, Địa chỉ, Hotline `1900 2224` bên trái; 2 dropdown chọn Tỉnh/Thành & Rạp bên phải.
3. **Lịch chiếu tại rạp (`| LỊCH CHIẾU PHIM TẠI ...`)**: Dải 5 ngày + lưới poster phim đang chiếu tại rạp (bấm vào phim mới bung danh sách giờ chiếu).
4. **Bảng giá vé (`| GIÁ VÉ ...`)**: Galaxy hiển thị trực tiếp **ảnh bảng giá chuẩn** (`592×333px`) theo từng cụm rạp (rạp có IMAX như Sala hiển thị 2 ảnh xếp chồng: Standard & IMAX), không dùng tab HTML.
5. **Địa chỉ & Bản đồ (`| ĐỊA CHỈ VÀ THÔNG TIN RẠP`)**: Nhúng trực tiếp Google Maps `<iframe>` (`592×250px`) kèm mô tả rạp.

---

## 5. Trang Đặt Vé (`/booking/`)
1. **Stepper 5 bước ngang** (`height: 74px`): `Chọn phim / Rạp / Suất` -> `Chọn ghế` -> `Chọn thức ăn` -> `Thanh toán` -> `Xác nhận`. Bước hiện tại màu `#034EA2`, bước chưa tới màu `#D0D0D0`.
2. **Thân trang 2 cột trên nền `#F9F9F9`**:
   - **Cột trái (~70%)**:
     - Step 1: 3 panel accordion (`Chọn vị trí` 14 tỉnh/thành -> `Chọn phim` -> `Chọn suất`).
     - Step 2–4 (sau khi đăng nhập): Sơ đồ ghế (tối đa 8 ghế/giao dịch, phân biệt thường/VIP/đôi/đã bán) -> Chọn bắp nước/combo -> Chọn cổng thanh toán, áp voucher hoặc đổi điểm Stars (`20–100 Stars`).
   - **Cột phải (`400px`) — Ticket Summary Sidebar**:
     - Dải màu cam `#F58020` cao `6px` trên đỉnh, nền trắng, đường cắt nét đứt `dashed #999`, hiển thị tổng tiền màu cam và cặp nút `Quay lại` / `Tiếp tục`.
