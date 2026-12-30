# 05. Bảng Đối Chiếu Toàn Diện (Gap Analysis): `galaxycine.vn` vs Codebase Hiện Tại

> Đối chiếu trực tiếp giữa Spec đo được trên `galaxycine.vn` và mã nguồn hiện tại (`src/`, `functions/api/`, `migrations/0001..0004`).

---

## 1. Nhóm UI / CSS / Visual Parity

| Hạng mục | `galaxycine.vn` (Chuẩn đo được) | Codebase hiện tại | Mức độ lệch |
|---|---|---|---|
| **Header Behavior** | `height: 114px`, `position: static`, `box-shadow: none` | `sticky top-0`, `h-[92px]` (`Header.tsx`) | Nhẹ (sticky tiện hơn, nhưng chiều cao & behavior khác bản gốc) |
| **Header Search** | Bung input nổi inline `224px -> 500px` khi focus, nhấn Enter tìm phim | Có ô input trong `Header.tsx` nhưng **chưa nối logic lọc/submit tìm kiếm** | **Trung bình** |
| **QuickBookingBar Mobile** | Ẩn hoàn toàn ở `< 1200px` (`hidden screen1200:grid`) | Hiện dạng xếp dọc trên mọi kích thước màn hình | Nhẹ (UX mobile hiện tại thực tế tiện hơn, cân nhắc giữ hoặc thu gọn) |
| **Movie Poster Radius** | Khung poster `border-radius: 10px` + viền trắng `1.6px`, card `gap: 24px` | `rounded-lg` (`8px`), không viền trắng | Nhẹ |
| **Age Badge Size** | `38×28px`, `font-size: 14px`, `font-weight: 700` | `text-[11px] px-1.5 py-0.5` (`AgeBadge.tsx`) — nhỏ hơn bản gốc | Nhẹ |
| **Mobile Drawer Side** | Trượt từ **cạnh phải** (`287px`), `Đăng Nhập` để ngoài top bar | Trượt từ **cạnh trái** (`w-72`), `Đăng Nhập` nằm cuối drawer (`MobileDrawer.tsx`) | Nhẹ |
| **Booking Stepper & Sidebar** | Stepper cao `74px`, chữ `16px`; Sidebar `400px`, viền cam đỉnh `6px`, nền trắng | Đã khớp màu `#034EA2`/`#F58020` và bố cục 2 cột + viền đỉnh cam `4px` | Khớp tốt |

---

## 2. Nhóm Tính năng Còn Thiếu hoặc Chưa Đầy Đủ

| Tính năng | Thực tế trên `galaxycine.vn` | Codebase hiện tại | Ưu tiên |
|---|---|---|---|
| **Tìm kiếm phim trên Header** | Gõ tên phim + Enter trả danh sách phim khớp | Ô search chỉ mở/đóng UI, chưa tìm kiếm thật | **Cao** |
| **Mega Menu `Phim` & `Rạp/Giá Vé`** | `Phim` hiện đủ 3 nhóm (Đang chiếu / Sắp chiếu / IMAX); `Rạp/Giá Vé` có Mega Menu 2 cột 7 vùng | `HeaderMegaMenu.tsx` chỉ hiện 4 phim Đang chiếu; `Rạp/Giá Vé` chỉ là link thường | **Trung bình** |
| **Trang Chi tiết Rạp (`/rap-gia-ve/:slug`)** | Có URL riêng từng rạp, gallery ảnh rạp, Google Maps `<iframe>` | `CinemasPage.tsx` gộp chung 1 URL `/rap-gia-ve`, chọn bằng dropdown, chưa có bản đồ | **Trung bình** |
| **Bộ chọn đổi Stars linh hoạt (20–100)** | Cho phép nhập/chọn từ `20` đến `100 Stars` mỗi giao dịch | `Step4Checkout.tsx` chỉ có 1 checkbox cố định `20 Stars`; backend `bookingPricing.ts` đã hỗ trợ bội số 20 nhưng chưa chặn trần `100 Stars` | **Cao** |
| **Form Đăng ký đủ trường** | 8 trường: Họ tên, Email, SĐT, Giới tính, Ngày sinh (`Ngày/Tháng/Năm`), Mật khẩu, Xác nhận MK, Checkbox điều khoản | `RegisterForm.tsx` chỉ có 5 trường (thiếu Giới tính, Ngày sinh, Checkbox điều khoản) | **Cao** |
| **Góc điện ảnh mở rộng** | Có trang `/dien-anh/` (lọc Thể loại), `/dien-vien/`, `/dao-dien/`, `/hoi-dap/` (FAQ) | Mới có `/binh-luan-phim` và `/khuyen-mai` | Thấp (mở rộng sau) |

---

## 3. Nhóm Nghiệp vụ Guest vs Member Cần Nâng Cấp

| Quy tắc nghiệp vụ | Chuẩn `galaxycine.vn` | Codebase hiện tại | Khác biệt / Rủi ro |
|---|---|---|---|
| **Ràng buộc Unique SĐT** | Email & SĐT định danh duy nhất, hợp lệ | `users.email` có `UNIQUE`, nhưng **`users.phone` chưa có `UNIQUE`** (`0001_init_schema.sql`) | Có thể tạo nhiều tài khoản trùng SĐT |
| **Hạng thành viên & Tích Stars** | 3 hạng theo **chi tiêu VND năm hiện tại** (`<2tr`: Star 3%, `2–4tr`: G-Star 5%, `>=4tr`: X-Star 7%); làm tròn `.1–.4` xuống, `.5–.9` lên | Hạng tính theo tổng `stars` (`<100` G-Star, `100–199` VIP, `>=200` X-Star); thưởng cứng `+10 Stars` mỗi đơn (`webhooks.ts`) | **Lệch mô hình tính hạng & tích điểm** |
| **Giới hạn & Hạn dùng Stars** | Đổi `20–100 Stars/đơn`; điểm hết hạn cuối năm dương lịch (`31/12`) | Chưa giới hạn trần `100 Stars/đơn` ở `bookingPricing.ts`; `stars_ledger` chưa có cột `expires_at` | Cần siết trần `100` và thêm chu kỳ năm |
| **Tiếp nối thao tác sau khi Guest đăng nhập** | Guest bấm suất chiếu / `Tiếp tục` -> mở Auth Modal -> đăng nhập xong đi thẳng sang bước kế | Hiện tại giữ được ghế ở Step 2 nhưng Guest phải bấm `Tiếp tục` thêm 1 lần nữa | Có thể auto-trigger `holdSeats` sau login |
| **Không hủy vé đã `PAID`** | Vé `PAID` tuyệt đối không hủy/hoàn online | Backend hiện tại đã chặn hủy vé `PAID` (chỉ cho hủy `PENDING`) | **Đã khớp chuẩn** |
| **Số ghế tối đa & Ghế lẻ** | Tối đa `8 ghế/đơn`, khóa ghế atomic + chặn orphan seat + cặp Sweetbox | Đã kiểm soát đủ phía Server + Client + E2E Playwright 6/6 PASS | **Đã khớp chuẩn (vượt trội về chống race-condition)** |
| **Vé U22 / CineG** | Chỉ bán tại quầy (trừ ngoại lệ), yêu cầu `<= 22 tuổi` + kiểm tra CCCD/HSSV | Mới hiển thị bảng giá tham khảo U22 ở `CinemasPage` | Chỉ cần trang thể lệ `/u22` & nhãn phân loại nếu bán online |

---

## 4. Đánh giá Tác động tới Backend Hiện Tại (Hono + D1 + SePay)

- **Phần giữ nguyên 100% (không cần đập đi làm lại)**:
  - Kiến trúc Hono + D1 + Web Crypto PBKDF2 + HttpOnly Session Cookie.
  - Lõi đặt vé Atomic (`seat_holds` + `booking_seats` + `db.batch`), quy tắc Orphan Seat & Sweetbox, SePay VietQR Webhook idempotent & Hàng đợi đối soát (`AdminPaymentAlertsPanel`), QR Check-in ký HMAC-SHA256.
- **Migration nhẹ đề xuất nếu muốn nâng cấp chuẩn 100% nghiệp vụ Galaxy (Phase 6 tùy chọn)**:
  - `0005_member_profile_and_stars_policy.sql`:
    - `ALTER TABLE users ADD COLUMN gender TEXT CHECK (gender IN ('MALE', 'FEMALE'));`
    - `ALTER TABLE users ADD COLUMN birth_date TEXT;`
    - `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone != '';`
    - `ALTER TABLE stars_ledger ADD COLUMN expires_at TEXT;`
  - Sửa logic ở `bookingPricing.ts` (giới hạn `20 <= useStars <= 100`), `userStarsRepository.ts` (tính tổng chi tiêu `bookings.total_amount` trong năm hiện tại để xếp hạng `Star` / `G-Star` / `X-Star` và lọc `stars_ledger` chưa hết hạn), và `webhooks.ts` (tính điểm thưởng theo `%` hạng thẻ làm tròn chuẩn `.5` lên).
