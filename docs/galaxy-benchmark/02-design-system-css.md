# 02. Hệ thống Design System & Computed CSS (`galaxycine.vn`)

> Toàn bộ thông số dưới đây đo trực tiếp bằng `window.getComputedStyle()` trên Chromium tại **Desktop (`1440x900`)** và **Mobile (`390x844`)**.

---

## 1. Color Palette (Bảng Màu Chuẩn)

| Token / Vai trò | Giá trị thực tế | Ghi chú sử dụng |
|---|---|---|
| `Primary Orange` | `#F58020` (`rgb(245, 128, 32)`) | Nút `Mua vé nhanh`, badge độ tuổi (`T13`/`T16`/`T18`), viền trên Sidebar Booking (`6px`), nút `Tiếp tục` |
| `Secondary Coral` | `#F26B38` (`rgb(242, 107, 56)`) | Nút `Mua vé` trên card hover, chữ nút outline `Xem thêm` |
| `Coral Hover / Border` | `#FB9440` (`rgb(251, 148, 64)`) | Hover nút `Mua vé`, viền & nền hover nút `Xem thêm`, hover nút `Trailer` (`80%` opacity) |
| `Primary Blue` | `#034EA2` (`rgb(3, 78, 162)`) | Thanh gạch dọc đầu mục (`4px`), tab active, nút ngày active, Stepper bước active, nút chọn giờ chiếu hover |
| `Page Background` | `#FFFFFF` (`rgb(255, 255, 255)`) | Nền trang chính & Header |
| `Booking Surface` | `#F9F9F9` (`rgb(249, 249, 249)`) | Nền vùng `.booking__wrapper` |
| `Text Heading / Title` | `#333333` (`rgb(51, 51, 51)`) | Tiêu đề phim `<h3>`, `<h1>` chi tiết phim, giờ chiếu |
| `Text Body` | `#4A4A4A` (`rgb(74, 74, 74)`) | Văn bản thân trang, menu nav, section heading `<h2>` |
| `Text Muted / Inactive` | `#777777` / `#D0D0D0` | Nút `Đăng Nhập` mobile (`#777`), bước chưa active trên Stepper (`#d0d0d0`), link Footer (`#d0d0d0`) |
| `Border / Dashed` | `#E5E7EB` / `#999999` | Viền nút giờ chiếu (`0.8px solid #e5e7eb`), đường cắt nét đứt Ticket Summary (`0.8px dashed #999`) |
| `Footer Background` | `#333333` (`rgb(51, 51, 51)`) | Nền Footer 3 tầng |

---

## 2. Typography Scale

- **Font Family**: `"Nunito Sans", sans-serif` (áp dụng toàn cục trên `body`).

| Thành phần | `font-size` | `font-weight` | `line-height` | `color` |
|---|---|---|---|---|
| `body` (Base) | `16px` | `400` | `24px` | `#4A4A4A` |
| Header Nav Item | `14px` | `400` | `21px` | `#4A4A4A` (hover `#F58020`) |
| Section Heading (`\| PHIM`) | `20px` | `700` | `30px` | `#4A4A4A` (`uppercase`) |
| Movie Detail `<h1>` | `28px` | `700` | `42px` | `#333333` |
| Cinema Detail `<h1>` | `22px` | `700` | `33px` | `#4A4A4A` |
| Movie Card Title `<h3>` | `16px` | `700` | `25.6px` | `#333333` |
| Booking Stepper Item | `16px` | `600` | `24px` | `#034EA2` (active) / `#D0D0D0` (inactive) |
| Button (`Mua vé` / `Xem thêm`) | `14px` | `400` | `21px` | `#FFFFFF` / `#F26B38` |
| Age Badge (`T13`/`T16`/`T18`) | `14px` | `700` | `21px` | `#FFFFFF` trên nền `#F58020` |

---

## 3. Layout, Container & Grid System

| Chỉ số | Desktop (`1440x900`) | Mobile (`390x844`) |
|---|---|---|
| **Header Height** | `114px` (`padding: 12px 0 8px`, `position: static`, `box-shadow: none`) | `80px` (`padding: 20px 0 8px`, `position: static`) |
| **Main Container `max-width`** | `1280px` (`max-w-screen-xl`, `px: 16px`, `pt: 24px`, `pb: 48px`) | `100%` (`px: 16px`, vùng nội dung `358.4px`) |
| **Hero Banner** | Wrapper `1440 × 351px`; slide `<img>` `1040 × 330px` (`aspect: 1360/450`, lộ mép 2 slide bên) | Wrapper `390 × 267px`; slide `<img>` `390 × 260px` (`aspect: 3/2`) |
| **QuickBookingBar** | Hiển thị từ `>= 1200px`: `max-w: 1152px`, `height: 56px`, `grid-cols-11`, nổi `position: absolute; bottom: 56px; transform: translate(-50%, 50%)` đè mép dưới Hero | **Ẩn hoàn toàn** (`display: none`) |
| **Movie Grid** | `4 cột` (`294px × 4`), `gap: 24px` | `2 cột` (`167.2px × 2`), `gap: 24px` |
| **Movie Poster** | `290.8 × 436.2px` (`aspect: 2/3`), khung bo `border-radius: 10px`, viền trắng `1.6px` | `164 × 246px` (`aspect: 2/3`) |

---

## 4. UI Patterns & Micro-interactions

- **Section Accent Bar**: `<span class="border-l-4 border-[#034ea2] mr-2">` -> chiều rộng thực `4px`, cao `21.6px`, cách chữ `8px`.
- **QuickBookingBar Shadow & Radius**: `border-radius: 4px`, `box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25)`. Nút `Mua vé nhanh` rộng `209.45px`, cao `56px`, `border-radius: 2px`.
- **Movie Card Hover**:
  - Overlay tối: `rgba(0, 0, 0, 0.5)`, `opacity: 0 -> 1` trong `300ms ease-in-out`.
  - Hai nút căn giữa xếp dọc, đồng kích thước `120px × 40px`, `border-radius: 4px`, `padding: 10px 20px`.
- **Outline Button (`Xem thêm`)**: `width: 160px`, `height: 42.6px`, `border: 0.8px solid #FB9440`, `border-radius: 4px`, chuyển sang nền `#FB9440` + chữ trắng khi hover.
- **Movie Detail Poster Overlap**: `.movie__thumbnail` đẩy lên trên nền backdrop đen `500px` bằng `translateY(-64px)` (`-translate-y-16`), viền trắng `1.6px`, `border-radius: 4px`, `drop-shadow-2xl`.
- **Ticket Summary Sidebar (Booking)**: rộng `400px`, `position: static` (không sticky ở `1440px`), thanh nhấn cam trên đỉnh cao `6px` bo tròn đỉnh `8px`, thân card nền `#FFFFFF` padding `16px`, đường cắt nét đứt `0.8px dashed #999999`.
- **Search Input (Header)**: bung inline `224px` (`h-8`, `border-radius: 6px`), tự giãn lên `500px` khi focus (`transition-all duration-700`).

> *Ghi chú tài liệu hình ảnh*: Toàn bộ phiên ghi hình trực quan từ 2 luồng quét (Desktop & Mobile) đã được lưu trong artifacts của phiên làm việc (`recording.mp4`, `recording_2.mp4`) để đối chiếu layout mà không hotlink tài nguyên độc quyền vào repo.
