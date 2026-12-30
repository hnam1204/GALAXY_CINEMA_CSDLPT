# 04. Luật Nghiệp vụ Thực tế: Khách Vãng Lai (Guest) vs Thành Viên (Member / G-Star)

> Tổng hợp từ thao tác thực nghiệm trên `galaxycine.vn` ở trạng thái chưa đăng nhập và trích xuất trực tiếp từ `/hoi-dap/`, `/u22/`, `/quy-che-hoat-dong/`, `/thoa-thuan-su-dung/`, `/tai-khoan/#policy!the-le`, `#policy!quyen-loi`, `#policy!huong-dan`.

---

## 1. Hành trình Khách Vãng Lai (Guest)

| Điểm vào thao tác | Hành vi thực tế trên `galaxycine.vn` | Kết luận ranh giới Guest |
|---|---|---|
| Bấm giờ chiếu (VD `19:45`) tại `/dat-ve/<slug>/` | **Không điều hướng**; URL giữ nguyên `/dat-ve/<slug>/`, lập tức bật **Auth Modal (`Đăng Nhập Tài Khoản`)**. | Bắt buộc đăng nhập trước khi vào sơ đồ ghế. |
| Truy cập trực tiếp `/booking/` | **Không redirect**; Guest được chọn đủ Step 1 (`Chọn vị trí -> Chọn phim -> Chọn suất`), nút `Tiếp tục` sáng lên. | Khi bấm `Tiếp tục` để qua Step 2 (`Chọn ghế`), bật ngay **Auth Modal**. |
| Quên mật khẩu | Tab `Quên Mật Khẩu?` yêu cầu nhập `Email`, nút `CẤP LẠI MẬT KHẨU`, validate rỗng `Email không được để trống!`. | Không lộ tài khoản tồn tại. |

### Cấu trúc Form Đăng Ký Thật (`Đăng Ký Tài Khoản` Modal)
Gồm **8 trường dữ liệu + 1 checkbox điều khoản** (tất cả đều bắt buộc, báo lỗi từng trường khi bỏ trống):
1. `Họ và tên` (`fullName`) — *"Họ và tên không được để trống!"*
2. `Email` (`email`) — *"Email không được để trống!"*
3. `Số điện thoại` (`phone`) — *"Số điện thoại không được để trống!"*
4. `Giới tính` (`gender`: radio `Nam` / `Nữ`) — *"Giới tính không được để trống!"*
5. `Ngày sinh` (3 ô số `Ngày` / `Tháng` / `Năm` + input `date`) — *"Ngày sinh không được để trống!"*
6. `Mật khẩu` (`password`) — *"Mật khẩu không được để trống!"*
7. `Nhập lại mật khẩu` (`confirmPassword`) — *"Nhập lại mật khẩu không được để trống!"*
8. Checkbox đồng ý **Điều khoản dịch vụ** và **Chính sách bảo mật**.

---

## 2. Quy tắc Tài khoản & Hạng Thành Viên G-Star

- **Tính hợp lệ của Email & SĐT**: Bắt buộc dùng email và SĐT thật thuộc sở hữu cá nhân; nếu rà soát thấy không hợp lệ, Galaxy có quyền khóa/xóa tài khoản không cần báo trước. Không hỗ trợ gộp điểm Stars từ nhiều tài khoản.
- **Độ tuổi**: Không ghi giới hạn tuổi tối thiểu cố định khi tạo tài khoản trong Quy chế (người dùng tự chịu trách nhiệm theo phân loại độ tuổi phim); riêng **Combo U22** áp dụng độ tuổi **13–22**, vé **U22** áp dụng **<= 22 tuổi**.
- **Xóa tài khoản**: Gửi yêu cầu tới `supports@galaxy.com.vn`, có hiệu lực trong **2 ngày làm việc**.

### Bảng Hạng Thành Viên (Chu kỳ chi tiêu năm dương lịch `01/01 – 31/12`, tính Vé + Bắp nước)

| Hạng thẻ | Chi tiêu tích lũy / năm (VND) | Tỷ lệ tích Stars | Quà sinh nhật (trong tháng sinh) | Quà lên / duy trì hạng (hạn 4 tháng) | Quà SN bé (`< 1m3`) |
|---|---|---|---|---|---|
| **Star** | `< 2.000.000` | **3%** | 1 Combo 2 | Không | 1 Combo 2 |
| **G-Star** | `2.000.000 – 3.999.999` | **5%** | 1 Combo 2 + 1 vé 2D | **2 vé 2D** | 1 Combo 2 |
| **X-Star** | `>= 4.000.000` | **7%** *(FAQ cũ 2023 ghi 10%)* | 1 Combo 2 + 2 vé 2D | **4 vé 2D** *(tối đa 4 vé nếu lên hạng trong cùng năm)* | 1 Combo 2 |

- **Điều kiện nhận quà sinh nhật**: Phát sinh ít nhất **1 giao dịch > 0 đ trong 12 tháng gần nhất**.
- **Vé tặng hạng thẻ**: Không áp dụng cho suất chiếu sớm (`sneak show`), thời hạn sử dụng **4 tháng**.

---

## 3. Hệ thống Điểm Stars

- **Tỷ lệ quy đổi**: `1 Star = 1.000 đ` (dùng thanh toán vé & bắp nước trên toàn quốc, không quy đổi tiền mặt, không hoàn khi giao dịch đã thành công).
- **Quy tắc làm tròn điểm**: Phần thập phân `.1 – .4` làm tròn xuống (`3.2 -> 3`); `.5 – .9` làm tròn lên (`3.5 -> 4`).
- **Giới hạn đổi điểm mỗi giao dịch**: **Tối thiểu `20 Stars`** và **tối đa `100 Stars` / giao dịch**.
- **Hạn sử dụng điểm**: **1 năm** theo năm dương lịch (`01/01 – 31/12`); hết chu kỳ điểm chưa dùng sẽ bị trừ/reset.
- **Kênh tích điểm**: Chỉ tích khi mua trực tiếp tại quầy (quét mã vạch app) hoặc Web/App Galaxy đã đăng nhập. Không tích điểm qua app bên thứ 3 (MoMo, 123Phim,...).

---

## 4. Quy định Vé U22 / CineG (`/u22/`)
- **Đối tượng**: Thành viên **<= 22 tuổi** (Combo U22: **13–22 tuổi**).
- **Xác minh tại rạp**: Bắt buộc xuất trình **Thẻ HSSV / CCCD / CMND** có ngày sinh.
- **Giới hạn**: Tối đa **1 vé U22 / 1 thẻ HSSV hoặc CCCD**; tối đa **1 Combo U22 / lượt mua**.
- **Kênh bán**: **Không áp dụng mua online** (chỉ mua trực tiếp tại quầy, ngoại lệ duy nhất mở online tại *Galaxy CineO Quang Trung*).
- **Giá & Cộng dồn**: Vé 2D từ `45.000 đ`, Combo 1 từ `49K`, Combo 2 từ `59K`; được tích điểm thành viên (Combo U22 tích `3%` cho mọi hạng), **không áp dụng đồng thời** khuyến mãi khác.

---

## 5. Chính sách Đặt Vé, Giữ Ghế, Hủy/Hoàn Tiền & Soát Vé
- **Số ghế tối đa**: **Tối đa 8 ghế / giao dịch**.
- **Giữ ghế**: Ghế chọn chỉ được đảm bảo khi bước vào quá trình giữ ghế/thanh toán.
- **Không hủy / Không đổi trả sau thanh toán**: Vé đã thanh toán thành công **không thể hủy, hoàn tiền hay đổi suất/ghế**. Trường hợp đặt nhầm suất, khách mang mã vé đến trực tiếp rạp **trước giờ chiếu** gặp Ban quản lý để xem xét hỗ trợ.
- **Lỗi trừ tiền nhưng không có mã vé** (sau 15–20 phút): Liên hệ `1900 2224` hoặc `hotro@galaxystudio.vn`; hoàn tiền **7–15 ngày làm việc** (ATM) hoặc **7–45 ngày làm việc** (Visa/Mastercard).
- **Nhận vé & Vào rạp**: Dùng tin nhắn/email xác nhận lấy vé giấy tại quầy **hoặc quét trực tiếp mã QR** để vào phòng chiếu.
