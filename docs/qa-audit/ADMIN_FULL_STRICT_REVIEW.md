# CINEMAVERSE · Kiểm toán nghiêm ngặt toàn bộ Admin Dashboard

01/01/2027 · UTC+7 · Windows · phiên bản bắt đầu `01df5ea` · Node 24.10.0 · SQLite 3.50.4 · Chromium 161.0.8219.4 · localhost

[Quyết định](#s1) · [Nghiệm thu](#s2) · [RBAC](#s3) · [Phép đo](#s4) · [Lỗi và cách sửa](#s5) · [Chỉ đọc và dọn sạch](#s6)

<a id="s1"></a>
## 1. Phán quyết cuối

**NO-GO — CÒN LỖI CẦN VÁ**

**Ưu tiên trước phát hành** là xác định phiên bản schema thực tế. Cả DB trắng và DB nâng từ 0015 trên mã mới đều giữ đủ 6.307 suất. Một DB từng áp dụng hai tệp 0016–0017 cũ có thể báo đủ 17 migration nhưng vẫn thiếu cột is_ended. Dựng lại trường hợp này từ Git cho kết quả health 200 và bốn API phim 500. Tình trạng trên remote là **NOT VERIFIED**. Hai D1 local được kiểm tra đều có cột mới và đủ 6 index.

**Ngay cả trên schema mới**, Hono cho phép đặt vé phim đã kết thúc hoặc rạp đã tắt. Khi giảm quota trong lúc còn đơn giữ voucher, một khoản nộp đủ và đúng hạn bị phân loại cần hoàn. Hai lô lịch cùng tranh chấp có thể trả thành công dù ghi thiếu. Không phát hành trước khi xử lý các ca này và chứng minh nâng cấp tương thích.

**11/21 mã cũ đã đóng theo tiêu chí kiểm tra, 10/21 chưa đóng.** Bảng §2 đối chiếu từng mã. Phần 5 tách lỗi phát hiện thêm khỏi các ca cũ. Điểm là đánh giá kỹ thuật theo độ nghiêm trọng và phạm vi bằng chứng, không phải tỷ lệ case qua. P0 hoặc P1 ảnh hưởng dữ liệu, quyền hay tiền đều chặn quyết định GO.

| Tiêu chí | Điểm /100 | Căn cứ |
|---|---:|---|
| Kiến trúc và AGENTS.md | 96 | 351 TS/TSX tại mốc đầu, 0 vượt trần, 697 cạnh đúng hướng. §4.6. |
| Cô lập bundle | 98 | 0/22 chunk Admin trên hai URL khách, 39/39 điều hướng Admin đúng chunk. CDN chưa đo. |
| D1 và hiệu năng | 62 | A/B qua nhưng schema cũ cùng tên migration chưa có đường nâng cấp. 5 kế hoạch quét bảng, 16 cần B-tree tạm. |
| Bảo mật và RBAC | 88 | 49/49 từ chối khách/thành viên, 43/43 từ chối STAFF, 6 DTO sạch theo danh sách. Còn lỗi che dữ liệu ngoài mẫu chuẩn. |
| Giao dịch và audit | 65 | 76 log trên luồng chuẩn, 1 bút toán đảo khi tranh hoàn. Giảm quota ảnh hưởng thanh toán và audit có thể thừa. |
| Nghiệp vụ 4 Phase | 72 | Còn bán được vé ngoài vòng đời, lô có thể ghi một phần, E-Voucher hiển thị sai trạng thái. |
| Hợp đồng lỗi và UX | 80 | 86/86 mã có ánh xạ. CSV sai thứ tự tham số, một số query trả Zod tiếng Anh, thiếu invalidation. |
| Kiểm định tự động | 74 | TypeScript và build kép qua, E2E 6/6. Vitest mặc định quá hạn cả 3 lượt, cấu hình chẩn đoán qua 86/86. |

**Giới hạn xác nhận chỉ đọc.** Chỉ tạo báo cáo này bằng thao tác biên tập. Trong lúc kiểm toán, tệp scripts/promote-admin.mjs thay đổi và có thêm tệp ngoài nhóm audit. Vì vậy không thể xác nhận toàn bộ worktree bất biến. §6 công bố cả hash thô lẫn đối chiếu độc lập bằng blob Git, không hoàn tác thay đổi bên ngoài.

**Phương pháp** · Dùng TypeScript Compiler API, Hono apiApp.request với handler gốc nạp bằng esbuild trong bộ nhớ, SQLite thật và phiên thử tự tạo. Các phép thử chèn dữ liệu, tranh chấp và lỗi có chủ đích chạy trên `:memory:`. Adapter tại `T/sqliteD1.ts:6–9,21–38` áp trần bind và BEGIN/COMMIT/ROLLBACK. Các kịch bản nâng cấp có runner riêng. Node dùng hàm so sánh tương thích của crypto cho Web Crypto. E2E và kiểm tra trình duyệt chạy Worker cục bộ, persistence E2E tách riêng. Không căn cứ vào nội dung tuyên bố đóng lỗi của báo cáo trước.

**Quy ước** · `H/` = `functions/api/routes/`, `R/` = `functions/api/repositories/`, `T/` = `functions/api/__tests__/`, `U/` = `src/features/admin/ui/`, `M/` = `src/features/admin/model/`. Các tệp SQL nằm dưới migrations/. Số dòng tại phiên bản được đo. Ký hiệu Q tham chiếu nguyên văn kế hoạch ở §4.3.

<a id="s2"></a>
## 2. Nghiệm thu lại các phát hiện sau bản vá

Đề bài gọi là 19 mục nhưng liệt kê **21 mã riêng biệt**. Bảng giữ cả 21. ĐÃ ĐÓNG chỉ áp dụng cho tiêu chí cũ có bằng chứng trong phạm vi local. CHƯA ĐÓNG dùng khi còn phản ví dụ trong cùng tiêu chí. Các vấn đề mới có mã riêng ở phần 5. Hai rủi ro có điều kiện là phiên bản DB trước đó và cách xen kẽ giữa các lần ghi.

| Mã | Trạng thái | Bằng chứng thực đo và nguồn |
|---|---|---|
| DB-01 | CHƯA ĐÓNG | A/B từ 0001 hoặc 0015 đều 17/17, giữ 6307/6307. DB đã áp dụng bản cũ vẫn thiếu is_ended, 4 API phim trả 500. `0016_admin_catalog_lifecycle.sql:3–8`, `R/movieRepository.ts:72–73,91,107`, §4.1. |
| IAM-01 | ĐÃ ĐÓNG | Hai cặp hạ quyền/khóa chéo qua repository đều 1 thành công + 409 LAST_ADMIN_PROTECTED, còn 1 ADMIN, 1 phiên của người thắng và 1 log, §3.3. `R/adminUserActionRepository.ts:35–50,63–80`. Lỗi khóa trùng đích được tách riêng. |
| IAM-02 | ĐÃ ĐÓNG | Cả 6 API STAFF trả 200, 0 khóa cấm, 0 giá trị đánh dấu rò rỉ kể cả trong combo. `R/adminOrderDetailRepository.ts:36–44`, `H/adminCheckinRoutes.ts:61–67`. |
| CMS-01 | ĐÃ ĐÓNG | Tạo 4 bản ghi rồi tắt/mở lại. 8 PATCH trả 200, 58 lần đối chiếu cột ngoài is_active đều khớp. `H/adminCmsRoutes.ts:27–54,73–76,94–96,110–113`, `H/adminCatalogRoutes.ts:30–39`. |
| AUD-01 | ĐÃ ĐÓNG | 2 lần hoàn cùng đơn sinh 1 REFUND, 1 log, bên thua 409 BOOKING_NOT_PAID. Resolve trên MATCHED trả 404 và 0 log thành công. `R/adminOrderDetailRepository.ts:94–117`, `R/adminPaymentRepository.ts:46–65`. |
| AUD-02 | CHƯA ĐÓNG | 28/28 route ghi có log cùng batch khi thành công, thêm hủy hộ, soát QR/tay và export. Tuy nhiên 2 lần khóa cùng MEMBER sinh 2 log cho 1 thay đổi. Lô tạo 0 suất cũng có log khi cạnh tranh. `R/adminUserActionRepository.ts:35–50`, `R/adminShowtimeBatchRepository.ts:80–88`. |
| OPS-01 | CHƯA ĐÓNG | CLOSED + PAID/PENDING chặn sửa phòng và tắt rạp 409. Rạp đã tắt và phim ended vẫn tạo được đơn mới 201. `R/adminCinemaRepository.ts:14–17,64–71,105–111`, `R/bookingRepository.ts:16–29`. |
| OPS-02 | CHƯA ĐÓNG | Mở lại bị chặn 409, lỗi INSERT thứ 41 rollback 0/100. Hai lô tranh chấp không tạo trùng giờ nhưng có thể trả 201 khi chỉ tạo 1/2 dù skipConflicts=false. `R/adminShowtimeListRepository.ts:75–93`, `R/adminShowtimeBatchRepository.ts:62–88`. |
| OPS-03 | ĐÃ ĐÓNG | 3 mẫu xung đột có ID khác nhau, dọn 2 cặp trống, còn 1 cặp bảo vệ. 5.124 ứng viên seed dọn xong, quét lại 0. `R/adminShowtimeOverlapRepository.ts:45–58,72–92`. Hạn mức invocation chưa đo trên Cloudflare. |
| FIN-01 | ĐÃ ĐÓNG | +20/−20 cùng hết hạn cuối năm VN, tổng SQL trước Math.max lúc 17:00:01 UTC bằng 0. Trừ thêm khi hết số dư trả 400. `R/adminUserActionRepository.ts:86–113`. |
| FIN-02 | CHƯA ĐÓNG | Hai ca quota và ngày đảo ngược đều 400. Còn chấp nhận 31/02 và giảm quota xuống mức đã dùng khi có lượt đang giữ. Thanh toán đủ tiền đúng hạn bị chuyển sang cần hoàn. `R/adminCatalogVoucherRepository.ts:79–102`. |
| LOG-01 | CHƯA ĐÓNG | depth 8 được cắt. 76 log trong mẫu chính qua so khớp, nhưng SĐT có khoảng cách, dạng +84 và IP rút gọn còn vấn đề. eventId có khoảng trắng ở hai đầu trả 200. `R/auditLogRepository.ts:3–5,19–37`, `functions/api/services/sepayPayload.ts:5–7`. |
| PAY-01 | ĐÃ ĐÓNG | Gây lỗi 500 có log ERROR cùng request_id. Thử lại khớp thanh toán. Khoản trễ thiếu tiền đồng nhất LATE_PAYMENT_NEEDS_REFUND ở cả hai bảng. `H/webhooks.ts:47–89`. |
| SQL-01 | ĐÃ ĐÓNG | 6/6 index tại schema mới. Q26, Q27 tra theo booking_id. Q42 dùng index theo phòng và theo showtime_id, không có TEMP. `0017_admin_users_and_cms.sql:26–29,38–40`. |
| SQL-02 | CHƯA ĐÓNG | Q60 có LIMIT ? bind=50 tại SQL. Q04, Q09, Q46, Q48, Q64 vẫn quét bảng. Nhánh GET voucher không tham số vẫn lấy toàn bộ. `R/adminUserQueryRepository.ts:90–100`, `H/adminCatalogRoutes.ts:56–60`. |
| SEC-01 | ĐÃ ĐÓNG | Thiếu nguồn 28/28 ghi bị 403. Đặt bộ đếm tới ngưỡng, 29/29 route gồm export trả 429 RATE_LIMITED và Retry-After. `functions/api/lib/rateLimit.ts:4–31`, §3.1. |
| UX-01 | CHƯA ĐÓNG | 86/86 mã có ánh xạ, 0 điểm toast thô, 3 ca bắt buộc trả 400 đúng tiếng Việt. Bốn query khác còn thông báo Zod tiếng Anh và CSV đảo code/message. `H/adminOrderRoutes.ts:44`, `U/orders/AdminOrdersView.tsx:47–55`. |
| UI-01 | CHƯA ĐÓNG | Đã có 3 nhóm điều khiển. API E-Voucher trả đủ 6 tên trường nhưng expiresAt có thể null, voucher tắt vẫn thỏa điều kiện hiện khả dụng. `U/users/AdminUserDetailModal.tsx:131–139`, `R/starsRedeemRepository.ts:46–60`. |
| UI-02 | CHƯA ĐÓNG | Kiểm tra 8 nhóm ở §4.6. Thiếu key chi tiết bài, phim, vé và thành viên ở các nhánh liên quan. `M/useAdminCatalogQueries.ts:27–112`, `M/useAdminOrdersQueries.ts:31–51`. |
| QA-01 | ĐÃ ĐÓNG | Ngày lập suất đã đổi sang date('now','+3 days') ở `T/adminAuditAndWebhooks.test.ts:33–36`. Khoảng voucher ở dòng 21 còn mốc cố định 2026–2030, cần bảo trì riêng. |
| DEV-01 | ĐÃ ĐÓNG | 0/224 TS và 0/127 TSX vượt trần tại mốc 428 tệp. Spec 05 đã tách helper, không còn AdminShowtimeForm.tsx. 697 cạnh import đúng hướng. §4.6. |

<a id="s3"></a>
## 3. Ma trận API Admin và RBAC bốn vai trò

### 3.1. AST, đăng ký Hono và HTTP

Hono có 82 cặp method/path. Trong phạm vi yêu cầu, **60/60** cặp trích từ AST khớp Hono, gồm 49 Admin, 5 bookings kể cả POST gốc và 6 auth. Đã chạy **240 request** với 4 vai trò, sau đó kiểm tra riêng nguồn gửi, hạn mức và luồng thành công. API Admin có 21 GET và 28 route ghi. Tất cả 49 route trả 401 UNAUTHORIZED cho khách, 403 FORBIDDEN cho MEMBER. 43/43 route chỉ ADMIN trả 403 FORBIDDEN cho STAFF. 6 route còn lại cho STAFF trả 200.

Trong bảng, G/M/S/A là GUEST/MEMBER/STAFF/ADMIN. Phiên yêu cầu đăng nhập. Chủ là chủ đơn. Mẫu dùng đơn PAID của MEMBER, Origin hợp lệ, body ghi tối thiểu thường là `{}`, ID không tồn tại cho một số PATCH/DELETE. STAFF soát bằng QR hợp lệ, ADMIN gửi body rỗng trong ma trận. Logout chạy sau cùng. Các số 400/404/409 đo phản hồi với input đó. Bảng thành công nghiệp vụ ở §4.4. Cột CSRF là HTTP khi thiếu Origin và Referer. RL ghi số lượt tối đa và độ dài cửa sổ theo phút, ví dụ 60/15 nghĩa là 60 lượt trong 15 phút. Dấu — là không áp dụng hoặc không có lời gọi giới hạn tại route.

| Method | Path | File:line | Quyền | G | M | S | A | CSRF | RL |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| GET | `/api/admin/audit-logs` | `H/adminAuditRoutes.ts:47` | A | 401 | 403 | 403 | 200 | — | — |
| GET | `/api/admin/webhook-logs` | `H/adminAuditRoutes.ts:52` | A | 401 | 403 | 403 | 200 | — | — |
| GET | `/api/admin/rooms` | `H/adminCatalogRoutes.ts:42` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/showtimes` | `H/adminCatalogRoutes.ts:49` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| GET | `/api/admin/vouchers` | `H/adminCatalogRoutes.ts:56` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/vouchers` | `H/adminCatalogRoutes.ts:67` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/vouchers/:code` | `H/adminCatalogRoutes.ts:76` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/combos` | `H/adminCatalogRoutes.ts:82` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/combos` | `H/adminCatalogRoutes.ts:83` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/combos/:id` | `H/adminCatalogRoutes.ts:88` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| POST | `/api/admin/checkin` | `H/adminCheckinRoutes.ts:13` | A,S | 401 | 403 | 200 | 400 | 403 | 120/15 |
| GET | `/api/admin/cinemas` | `H/adminCinemaRoutes.ts:56` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/cinemas` | `H/adminCinemaRoutes.ts:58` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/cinemas/:id` | `H/adminCinemaRoutes.ts:65` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/cinemas/:cinemaId/rooms` | `H/adminCinemaRoutes.ts:72` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/rooms` | `H/adminCinemaRoutes.ts:76` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/rooms/:id` | `H/adminCinemaRoutes.ts:83` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/cms/banners` | `H/adminCmsRoutes.ts:66` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/cms/banners` | `H/adminCmsRoutes.ts:67` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/cms/banners/:id` | `H/adminCmsRoutes.ts:74` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| DELETE | `/api/admin/cms/banners/:id` | `H/adminCmsRoutes.ts:82` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/cms/promotions` | `H/adminCmsRoutes.ts:87` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/cms/promotions` | `H/adminCmsRoutes.ts:88` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/cms/promotions/:id` | `H/adminCmsRoutes.ts:95` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/cms/articles` | `H/adminCmsRoutes.ts:102` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/cms/articles` | `H/adminCmsRoutes.ts:103` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/cms/articles/:id` | `H/adminCmsRoutes.ts:110` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/stats` | `H/adminDashboardRoutes.ts:8` | A,S | 401 | 403 | 200 | 200 | — | — |
| GET | `/api/admin/movies` | `H/adminMovieRoutes.ts:61` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/movies` | `H/adminMovieRoutes.ts:75` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| PATCH | `/api/admin/movies/:id` | `H/adminMovieRoutes.ts:85` | A | 401 | 403 | 403 | 404 | 403 | 60/15 |
| GET | `/api/admin/orders` | `H/adminOrderRoutes.ts:57` | A,S | 401 | 403 | 200 | 200 | — | — |
| GET | `/api/admin/orders/export` | `H/adminOrderRoutes.ts:63` | A | 401 | 403 | 403 | 200 | — | 20/15 |
| GET | `/api/admin/orders/:code` | `H/adminOrderRoutes.ts:94` | A,S | 401 | 403 | 200 | 200 | — | — |
| POST | `/api/admin/orders/:code/cancel` | `H/adminOrderRoutes.ts:101` | A | 401 | 403 | 403 | 400 | 403 | 30/15 |
| POST | `/api/admin/orders/:code/refund` | `H/adminOrderRoutes.ts:110` | A | 401 | 403 | 403 | 400 | 403 | 30/15 |
| GET | `/api/admin/payment-alerts` | `H/adminPaymentRoutes.ts:10` | A,S | 401 | 403 | 200 | 200 | — | — |
| POST | `/api/admin/payment-alerts/:id/resolve` | `H/adminPaymentRoutes.ts:13` | A | 401 | 403 | 403 | 400 | 403 | 30/15 |
| GET | `/api/admin/revenue/summary` | `H/adminRevenueRoutes.ts:25` | A | 401 | 403 | 403 | 200 | — | — |
| GET | `/api/admin/showtimes` | `H/adminShowtimeRoutes.ts:61` | A,S | 401 | 403 | 200 | 200 | — | — |
| GET | `/api/admin/showtimes/overlaps` | `H/adminShowtimeRoutes.ts:67` | A | 401 | 403 | 403 | 200 | — | — |
| POST | `/api/admin/showtimes/cleanup-overlaps` | `H/adminShowtimeRoutes.ts:78` | A | 401 | 403 | 403 | 200 | 403 | 30/15 |
| POST | `/api/admin/showtimes/batch` | `H/adminShowtimeRoutes.ts:85` | A | 401 | 403 | 403 | 400 | 403 | 30/15 |
| PATCH | `/api/admin/showtimes/:id/status` | `H/adminShowtimeRoutes.ts:93` | A | 401 | 403 | 403 | 400 | 403 | 60/15 |
| GET | `/api/admin/users` | `H/adminUserRoutes.ts:41` | A | 401 | 403 | 403 | 200 | — | — |
| GET | `/api/admin/users/:id` | `H/adminUserRoutes.ts:50` | A | 401 | 403 | 403 | 200 | — | — |
| PATCH | `/api/admin/users/:id/status` | `H/adminUserRoutes.ts:54` | A | 401 | 403 | 403 | 400 | 403 | 40/15 |
| PATCH | `/api/admin/users/:id/role` | `H/adminUserRoutes.ts:61` | A | 401 | 403 | 403 | 400 | 403 | 40/15 |
| POST | `/api/admin/users/:id/stars-adjust` | `H/adminUserRoutes.ts:68` | A | 401 | 403 | 403 | 400 | 403 | 40/15 |
| POST | `/api/auth/register` | `H/auth.ts:32` | Mở | 400 | 400 | 400 | 400 | 403 | 5/15 |
| POST | `/api/auth/login` | `H/auth.ts:70` | Mở | 400 | 400 | 400 | 400 | 403 | 10/15 |
| POST | `/api/auth/logout` | `H/auth.ts:91` | Mở | 200 | 200 | 200 | 200 | 403 | — |
| GET | `/api/auth/session` | `H/auth.ts:98` | Tùy chọn | 200 | 200 | 200 | 200 | — | — |
| GET | `/api/auth/me` | `H/auth.ts:99` | Phiên | 401 | 200 | 200 | 200 | — | — |
| POST | `/api/auth/forgot-password` | `H/auth.ts:101` | Mở | 400 | 400 | 400 | 400 | 403 | 10/15 |
| GET | `/api/bookings/:code/status` | `H/bookingReadRoutes.ts:13` | Chủ,A | 401 | 200 | 403 | 200 | — | — |
| GET | `/api/bookings/:code` | `H/bookingReadRoutes.ts:29` | Chủ,A | 401 | 200 | 403 | 200 | — | — |
| POST | `/api/bookings/quote` | `H/bookingWriteRoutes.ts:63` | Phiên | 401 | 400 | 400 | 400 | 403 | — |
| POST | `/api/bookings` | `H/bookingWriteRoutes.ts:69` | Phiên | 401 | 400 | 400 | 400 | 403 | 15/15 |
| POST | `/api/bookings/:code/cancel` | `H/bookingWriteRoutes.ts:90` | Chủ,A | 401 | 409 | 403 | 409 | 403 | — |

- `H/bookingRouteShared.ts:46–54` và các dòng booking trong bảng. STAFF đọc chi tiết, đọc status, hủy đơn của MEMBER đều trả **403 FORBIDDEN**. ADMIN hủy hộ một đơn PENDING hợp lệ qua URL này trả 200 và có audit. URL chung không gọi hạn mức Admin, xem §5.
- **Soát tay** là nhánh của cùng POST checkin. STAFF gửi bookingCode và reason trả 403 **MANUAL_CHECKIN_ADMIN_ONLY**, không phải mã FORBIDDEN chung. HTTP bị chặn đúng nhưng mã máy khác yêu cầu tuyệt đối. ADMIN soát tay hợp lệ trả 200. `H/adminCheckinRoutes.ts:13–22`.
- `functions/api/app.ts:30–31`, `functions/api/middleware/csrf.ts:18–35`. 28/28 thao tác ghi Admin thiếu nguồn nhận 403 CSRF_FORBIDDEN. Cả 28 và GET export đều có enforceAuthRateLimit. Đo 29 route với hàng auth_rate_limits được đặt bằng đúng ngưỡng và còn hạn tại khóa mà handler dùng, sau đó chạy lệnh tăng bộ đếm gốc. **29/29 trả 429 RATE_LIMITED**, có Retry-After và tổng 0 audit nghiệp vụ mới. Không mô phỏng lưu lượng mạng thực. Một số route dùng cùng nhóm admin-catalog theo actor.

### 3.2. Dữ liệu STAFF

Đơn tự dựng có 1 ghế A1, 1 combo đơn giá 10.000, ghi chú có email và điện thoại giả, một giao dịch OVERPAID_MATCHED 105.000 so với 100.000, nội dung chuyển khoản đánh dấu và QR ký hợp lệ. Quét toàn bộ JSON gồm data/error/meta, mảng và object con. Kiểm tra cả tên khóa và giá trị đánh dấu. Kết quả **0/6 phản hồi có trường cấm, 0 giá trị đánh dấu**.

Danh sách cấm gồm totalAmount, unitPrice, basePrice, vipPrice, sweetboxPrice, ticketSubtotal, comboSubtotal, discount, revenue, dailyRevenue7d, qrToken, transferContent, amount, expectedAmount, discrepancyAmount, checkinNote, customerEmail, customerPhone. Quét không phân biệt hoa thường, còn bao gồm biến thể chứa price, amount, discount, revenue, subtotal, email và phone.

| Route sau /api | HTTP | Bản ghi/đối tượng | Tập khóa thực thấy (bỏ chỉ số mảng) |
|---|---:|---:|---|
| `/admin/checkin` | 200 | 1 | bookingCode, checkedInAt, cinemaName, data, error, format, id, meta, movieName, roomName, seats, showDate, showTime, status |
| `/admin/stats` | 200 | 1 | checkedInCount, data, error, meta, openAlertsCount, paidBookingsCount, recentBookings, todayBookings, todayBookingsCount, todayCheckins |
| `/admin/orders` | 200 | 1 | ALL, CANCELLED, EXPIRED, PAID, PENDING, REFUNDED, bookingCode, checkedInAt, cinemaName, createdAt, data, error, format, id, items, limit, meta, movieName, page, roomName, seats, showDate, showTime, status, statusCounts, total |
| `/admin/orders/:code` | 200 | 1 | bookingCode, checkedInAt, cinemaName, combos, createdAt, data, error, format, id, meta, movieName, name, quantity, roomName, seats, showDate, showTime, status |
| `/admin/payment-alerts` | 200 | 1 | bookingCode, bookingId, createdAt, data, error, id, meta, status |
| `/admin/showtimes` | 200 | 20 | cinemaId, cinemaName, data, error, format, id, items, limit, meta, movieId, movieName, page, pendingSeatsCount, roomId, roomName, showDate, showTime, soldSeatsCount, status, total, totalSeats |

Nguồn đối chiếu `H/adminDashboardRoutes.ts:8–20`, `R/adminOrderQueryRepository.ts:59–68`, `R/adminOrderDetailRepository.ts:36–44`, `R/adminShowtimeListRepository.ts:43–56`, `H/adminCheckinRoutes.ts:62–67`, `R/adminPaymentRepository.ts:15–31`.

### 3.3. ADMIN cuối, phiên và cạnh tranh

| Kịch bản riêng | Kết quả |
|---|---|
| 2 ADMIN hạ quyền lẫn nhau, Promise.allSettled trực tiếp repo | 1 fulfilled, 1 rejected 409 LAST_ADMIN_PROTECTED. Còn 1 ADMIN active với 1 phiên. Người bị hạ còn 0 phiên, 1 USER_ROLE_CHANGED đúng actor/target. |
| 2 ADMIN khóa lẫn nhau, cùng phép đo | 1 fulfilled, 1 rejected 409 LAST_ADMIN_PROTECTED. Còn 1 ADMIN active với 1 phiên, tài khoản bị khóa còn 0 phiên. 1 USER_DISABLED đúng actor/target. |
| Hạ quyền chéo qua 2 request Hono | 200/401 UNAUTHORIZED, còn 1 ADMIN active, 1 phiên và 1 log. Thứ tự xác thực khác khi gọi thẳng repo. |
| Tự khóa và tự hạ quyền | 400 CANNOT_MODIFY_SELF_ACCESS ở cả hai request. |
| Khóa user, đăng nhập, kiểm tra phiên bị sót | 200, sessions 1 → 0. Login đúng mật khẩu 403 ACCOUNT_DISABLED. Cấp lại riêng từng phiên thử cho tài khoản bị khóa, requireAuth trả 403 ACCOUNT_DISABLED và xóa phiên, optionalAuth trả 200 user=null và xóa phiên. |
| Mở lại, cấp phiên và đổi role | Đổi role 200, sessions 1 → 0. `R/adminUserActionRepository.ts:35–50,63–80` ghép DELETE và audit cùng UPDATE. |
| 2 ADMIN khóa cùng một MEMBER | Repo có 1 thành công và 1 lỗi 409 LAST_ADMIN_PROTECTED dù đích là MEMBER, 2 log. Gọi lại khi đã khóa trả 200, log thứ 3. Hai PATCH Hono tới cùng đích ở fixture riêng trả 200/200, 2 log. |

`H/auth.ts:70–82`, `functions/api/middleware/auth.ts:10–38` phân biệt tài khoản bị vô hiệu hóa và cookie không còn phiên. **NOT VERIFIED** lịch xen kẽ thực tế giữa nhiều Worker và D1 remote.

### 3.4. STAFF trên Chromium thật

Đăng ký hai tài khoản thử qua API local (201), đăng xuất, gán role bằng helper của repo rồi đăng nhập lại (200, xác nhận STAFF/ADMIN trong response). Sidebar STAFF có đúng 5 đích dashboard, orders, checkin, alerts, showtimes. `U/AdminSidebar.tsx:12–51,86–99`, `U/AdminOnlyGuard.tsx:5–12`. Với từng page.goto dùng tải tài liệu mới, quan sát main từ addInitScript bằng MutationObserver và requestAnimationFrame. Đếm form, bảng, input, grid, canvas, mẫu tiền, marker email giả, h1 khác nội dung từ chối và mọi request /api/admin/.

| URL STAFF | HTTP HTML | Có tiêu đề từ chối | Khung hình | Chỉ dấu dữ liệu / tiêu đề khác | API Admin |
|---|---:|---|---:|---:|---:|
| `/admin/revenue` | 200 | Có | 67 | 0 / 0 | 0 |
| `/admin/movies` | 200 | Có | 65 | 0 / 0 | 0 |
| `/admin/cinemas` | 200 | Có | 63 | 0 / 0 | 0 |
| `/admin/catalog` | 200 | Có | 73 | 0 / 0 | 0 |
| `/admin/users` | 200 | Có | 71 | 0 / 0 | 0 |
| `/admin/cms` | 200 | Có | 68 | 0 / 0 | 0 |
| `/admin/webhooks` | 200 | Có | 65 | 0 / 0 | 0 |
| `/admin/audit` | 200 | Có | 65 | 0 / 0 | 0 |

HTML 200 là phản hồi SPA. 8/8 URL bị chặn ở giao diện. Không thấy dấu hiệu nháy dữ liệu trong 537 khung và các thay đổi DOM, 0 request Admin trong 8 lần mở. **NOT VERIFIED** toàn bộ pixel trước khi vẽ, trình duyệt khác và mọi thiết bị vật lý.

<a id="s4"></a>
## 4. Kết quả thực đo kỹ thuật

### 4.1. Nâng cấp schema và tính toàn vẹn

Runner độc lập dùng Node 24.10.0, SQLite 3.50.4 và 4 DB `:memory:`, exit 0. Bật và kiểm tra `PRAGMA foreign_keys = ON`, mở transaction cho từng tệp, chạy `PRAGMA foreign_key_check` trước COMMIT, rollback nếu phát hiện vi phạm. Hai luồng chính dùng 17 tệp hiện hành theo thứ tự. Hai đối chứng dùng 0001–0015 hiện hành và nội dung 0016–0017 đọc từ `git show fe3b5a6`. Đã đóng các kết nối. Dữ liệu có quan hệ thật trong SQLite, đều là bản ghi giả lập trên máy.

| Luồng hiện hành | Commit | FK trước mỗi COMMIT | Phim / suất / rạp / phòng / combo danh mục tại 0015 → 0016 → 0017 | User / PAID / ghế / combo đơn / giao dịch / Stars | Kiểm tra cuối |
|---|---:|---|---|---|---|
| A · tạo mới | 17/17 | 0 lỗi | 24 / 6.307 / 17 / 36 / 4 tại cả 3 mốc | 0 / 0 / 0 / 0 / 0 / 0 | integrity_check = ok, foreign_key_check = [] |
| B · thêm đơn sau 0015 | 17/17 | 0 lỗi | 24 / 6.307 / 17 / 36 / 4 tại cả 3 mốc | 1 / 1 / 1 / 1 / 1 / 1 tại cả 3 mốc | integrity_check = ok, foreign_key_check = [] |

Đơn B trị giá 110.000 đồng, gồm vé 95.000 và combo 15.000, EARN +3. Mất **0/6.307** suất ở cả hai ca. Đối chiếu toàn bộ cột đã có ở mốc 0015 trên 20 bảng, sắp theo bảng và cột đầu tiên. SHA-256 của mỗi luồng giữ nguyên qua ba mốc, kể cả trước và sau khi xây lại stars_ledger ở `0017_admin_users_and_cms.sql:7–29`.

| Luồng | SHA-256 dữ liệu 0015 = 0016 = 0017 |
|---|---|
| A | `f91c91771ac8409659993647f2d6009a4b2d1d14cd8c13b084980a631c23d9f5` |
| B | `ed57a0a47d356b65460aabcf7230123d60745003b70d8a9c87247d9f5d7da021` |

**Đối chứng schema cũ có cùng tên tệp**

| Đường chạy | Kết quả SQLite/Hono |
|---|---|
| A cũ, chưa có đơn | Commit 17/17, số suất 6.307 → 0. Thiếu movies.is_ended, 0/6 index yêu cầu. Áp lại 0016 mới trên DB này gặp `duplicate column name: is_featured`. |
| B cũ, có đơn và các bảng con | Chỉ 15/17 commit. Kiểm FK phát hiện vi phạm ở 0016 và runner rollback. |
| App mới trên A cũ | GET /api/health 200. GET /api/movies, /api/movies/david, /api/movies?q=david, /api/admin/movies?page=1 đều 500 INTERNAL_ERROR. SQLite báo `no such column: is_ended`. |

Bản 0016 cũ thay bảng movies, cho phép status='ended'. Bản mới dùng ALTER bổ sung cờ ở `0016_admin_catalog_lifecycle.sql:3–8`. Health chỉ chạy SELECT 1 tại `H/health.ts:6–8`. Wrangler cài tại máy lọc theo tên đã áp dụng (node_modules/wrangler/wrangler-dist/cli.js, dòng 122068–122085). Không có 0018 trong cây đã kiểm. Đây là lỗi tương thích có điều kiện. **NOT VERIFIED** lịch sử migration, dữ liệu và phiên bản schema tại production.

### 4.2. Nghiệp vụ, tranh chấp và dữ liệu tài chính

#### Vòng đời, lịch và phòng

| Phép thử độc lập tại local | Kết quả quan sát | Đối chiếu |
|---|---|---|
| CLOSED tương lai +1 giờ, lần lượt PAID và PENDING chưa hết hạn | Mỗi ca sửa hàng phòng 409 ROOM_HAS_ACTIVE_BOOKINGS, tắt rạp 409 CINEMA_HAS_ACTIVE_BOOKINGS. Vẫn 10 hàng, active=1, 0 log thay đổi. | `R/adminCinemaRepository.ts:14–17,64–71,105–111` |
| Tắt rạp không có đơn đang hoạt động, kiểm tra thêm vé PAID thuộc suất CLOSED ngày 01/01/2026 | Tắt 200, rạp không xuất hiện ở GET /api/cinemas. Danh sách vé thành viên và chi tiết vé cũ vẫn 200. | `R/adminCinemaRepository.ts:64–71`, `H/bookingReadRoutes.ts:29–36` |
| Đánh dấu phim kết thúc, sửa lại, xem qua các danh sách | PATCH 200, is_ended=1. Public ẩn và detail 404. Admin chỉnh được, danh sách lọc trả ended. Nhánh không filter vẫn trả showing. | `H/adminMovieRoutes.ts:61–71`, `R/adminCatalogMovieRepository.ts:15–23` |
| Hai DB riêng cho phim ended và rạp tắt | Tạo lịch đơn 201, tạo lô 201. Lịch public vẫn isBookable=true. Quote 200, giữ ghế 200, tạo đơn 201. Mỗi DB có 1 PENDING mới. Suất OPEN đã có trước khi tắt rạp cũng vẫn mở. | `R/adminCatalogShowtimeRepository.ts:14–26`, `R/showtimeRepository.ts:40–45,73–95`, `R/bookingRepository.ts:16–29` |
| Đóng suất 10:00, thêm 10:05 rồi mở lại suất cũ | 200 → 201 → 409 SHOWTIME_CONFLICT. | `R/adminShowtimeListRepository.ts:75–93` |
| Hai lô lệch 5 phút, cùng phòng, skipConflicts=false | Gọi Hono bình thường 5/5 lượt cho 201 và 409. Trực tiếp repository 5/5 lượt cả hai fulfilled, số tạo 1 và 0, số báo bỏ qua 0 và 0, có 2 log. Không thấy 2 suất OPEN chồng nhau trong các lượt này. | `R/adminShowtimeBatchRepository.ts:35–62,72–88` |
| Lô A 10:00 và 16:00, B 10:05 và 19:00. Giữ hai request tại điểm ngay trước db.batch rồi thả cùng lúc | Hono 201/201, thực ghi 2 và 1, chỉ 3 OPEN. Không báo bỏ qua, cả 2 log đều ghi requestedCount=2 và skippedCount=0, thiếu số thực tạo. Khoảng chiếm phòng gồm thời lượng phim cộng 15 phút, so sánh hai đầu bằng dấu nhỏ hơn. | `R/adminShowtimeBatchRepository.ts:44–62,72–88` |
| Lô 100 suất, đối chứng với TEMP TRIGGER ép lỗi tại INSERT thứ 41 | Thành công 201, 100 suất và 1 log SHOWTIMES_BATCH_CREATED. Gây lỗi 500 INTERNAL_ERROR, 0 suất mới và 0 log. Giao dịch rollback đúng khi SQL thực sự ném lỗi. | `R/adminShowtimeBatchRepository.ts:72–88`, `T/sqliteD1.ts:21–38` |
| Quét 5 suất OPEN gồm 10:00 trống, 10:05 PAID và 13:00/13:05/13:15 trống | 3 cặp, 2 dọn được, 1 bảo vệ, 0 mẫu keepId=conflictId. Dry run dọn 0. Thực dọn 2, còn cặp bảo vệ. Các suất có PAID hoặc PENDING còn hạn được kiểm tra vẫn giữ nguyên. | `R/adminShowtimeOverlapRepository.ts:45–58,72–92` |

#### Tài chính và xuất dữ liệu

- **Stars.** POST điều chỉnh +20 rồi −20 đều 201. Hai bút toán hết hạn cùng `2027-12-31 17:00:00` UTC. Thay mốc so sánh trong phép cộng SQL thành 17:00:01 UTC cùng ngày, tổng trước Math.max bằng 0. Trừ thêm bị 400. Xem `R/adminUserActionRepository.ts:86–113` và I4.
- **Voucher.** used_count=3, max_usage=9, valid_from=2027-01-01. PATCH maxUsage=1 và validTo=2026-12-31 đều 400, 0 log thành công. PATCH validTo=2027-02-31 lại 200. Với 1 đơn PENDING đang giữ lượt, giảm maxUsage xuống 3 thành công. Nộp đủ 90.000 đồng (đã giảm 10.000) trước hạn trả HTTP 200, LATE_PAYMENT_NEEDS_REFUND, đơn vẫn PENDING. I5 vẫn 0 vì chỉ so lượt đã dùng. Xem `R/adminCatalogVoucherRepository.ts:79–102`, `R/bookingCreationRepository.ts:33–38`, `functions/api/services/sepayPaymentService.ts:62–70,83–88`.
- **CSV.** GET /api/admin/orders/export trả 200, BOM ba byte `ef bb bf`, đúng 2.000 dòng dữ liệu, `Cache-Control: private, no-store`, 1 ORDERS_EXPORTED. Thêm đơn thứ 2.001 trả 400 EXPORT_LIMIT_EXCEEDED. Sáu lượt xuất Hono riêng với ký tự đầu `=`, `+`, `-`, `@`, `\t`, `\r` đều 200, 6/6 ô đã escape, 6 log. Đo nội dung trả về, **NOT VERIFIED** cách từng phiên bản Excel nhập tệp. Xem `H/adminOrderRoutes.ts:63–90`, `functions/api/lib/csvSafe.ts:3–8`.
- **Refund và resolve.** Promise.allSettled gọi repo hai lần cùng một PAID cho 1 thành công, 1 lỗi 409 BOOKING_NOT_PAID, đúng 1 REFUND và 1 ADMIN_BOOKING_REFUNDED. Đối chứng hoàn sau soát vé trả 409 BOOKING_ALREADY_CHECKED_IN. Resolve giao dịch MATCHED bị 404 PAYMENT_ALERT_NOT_FOUND và 0 PAYMENT_ALERT_RESOLVED. Xem `R/adminOrderDetailRepository.ts:94–117`, `R/adminPaymentRepository.ts:46–65`.

### 4.3. Index, trần bind và EXPLAIN QUERY PLAN

Schema hiện hành kết thúc với 77 index theo phép đếm SQLite, đủ cả 6 tên cần kiểm. Định nghĩa tại `0017_admin_users_and_cms.sql:26–29,38–40`. Đã thấy cả 6 trên hai D1 local khi kiểm tra cuối.

| Index | Cột theo thứ tự | Được chọn trong các plan dưới đây |
|---|---|---|
| idx_stars_ledger_user_exp | user_id, expires_at | Q45, Q48, Q51, Q53, Q56, Q57 |
| idx_stars_ledger_booking_type | booking_id, type | Có trong schema, không thấy planner chọn trong 69 plan |
| idx_payment_tx_booking_created | booking_id, created_at DESC | Q26 |
| idx_stars_ledger_booking_created | booking_id, created_at DESC | Q27 |
| idx_bookings_showtime_status_exp | showtime_id, status, expires_at | Q42 |
| idx_showtimes_status_room_date | status, room_id, show_date, show_time, id | Q40, Q42 |

**Trần 100 tham số trên một câu SQL.** Đếm trực tiếp số đối số mỗi lần bind trong adapter khi Hono xử lý fixture. Giới hạn theo statement khác với tổng số statement trong batch. Lớn nhất quan sát được là **50**, không có lần nào vượt 100 trong các phép đo này.

| Request / fixture | HTTP | Lượt bind | Max bind/câu | Statement trong batch | Kết quả |
|---|---:|---:|---:|---:|---|
| 2.000 đơn, admin/orders?limit=50 | 200 | 8 | 45 | — | 50 đơn |
| 2.000 đơn, member/tickets?limit=50 | 200 | 7 | 50 | — | 50 vé |
| admin/users/:id | 200 | 12 | 20 | — | 20 đơn, 50/152 dòng lịch sử Stars. Q60 LIMIT ? nhận 50 từ SQL |
| 2.000 đơn, admin/orders/export | 200 | 52 | 45 | — | 2.000 dòng, 1 audit riêng |
| Lô 100 suất | 201 | 109 | 13 | 101 | 100 INSERT và 1 audit |
| Cùng lô gây lỗi | 500 | 109 | 13 | 101 | rollback 100% |
| Quét thử overlap seed | 200 | 6 | 3 | — | 5.124 ứng viên, 0 thay đổi |
| Dọn overlap thật trên DB RAM | 200 | 121 | 45 | 115 | 114 UPDATE, mỗi câu tối đa 45 ID, và 1 audit, dọn 5.124 |
| Quét lại | — | 4 | 3 | — | 0 cặp còn lại trong tập seed này |

Cần phân biệt 114 nhóm ID với **một** lần gọi db.batch. **NOT VERIFIED** giới hạn số truy vấn mỗi invocation, chi phí đọc/ghi, CPU, độ trễ và lịch cạnh tranh trên D1 remote. Đo tại SQLite 3.50.4, không ngoại suy lựa chọn planner sang mọi phân bố dữ liệu.

**20/20 biến thể request trả 200**, gồm A audit, W webhook, K stats, O đơn hàng theo trạng thái/mã GLX/SĐT/ngày VN/chi tiết/CSV, R doanh thu, M phim, S lịch, X overlap, U người dùng theo role/email/SĐT/chi tiết, B banner, P promotion, C article. Thu SQL từ ứng dụng cùng tham số bind rồi giải thích bằng SQLite. Bên dưới là 69 kế hoạch và 236 dòng kết quả, dạng `id | parent | notused | detail`. Khoảng trắng của SQL được gộp cho dễ đọc. Không in giá trị tham số.

| Dạng thực thi | Tất cả các kế hoạch liên quan |
|---|---|
| SCAN bảng, 5 | Q04 bookings, Q09 b (đếm theo trạng thái), Q46 và Q48 u (tìm email), Q64 banners |
| SCAN qua index, 6 | Q07 và Q29 b, Q38 movies, Q44/Q47/Q50 users |
| SCAN CONSTANT ROW | Q05, Q57. Không đọc toàn bảng từ toán tử này |
| USE TEMP B-TREE, 18 toán tử / 16 kế hoạch | Q01, Q03, Q06, Q18, Q22, Q29, Q33, Q34, Q35 ×2, Q36 ×2, Q39, Q48, Q59, Q60, Q64, Q66 |
| CORRELATED SCALAR SUBQUERY, 9 kế hoạch | Q31, Q35, Q36, Q39, Q41, Q42, Q45, Q48, Q51 |

Q26 và Q27 dùng index trực tiếp với booking_id. Q42 tìm theo status rồi đối chiếu đơn bằng covering index, không cần TEMP. Q60 đã chặn số dòng tại SQL nhưng vẫn sắp phần cuối của ORDER BY. Chi phí quét cần đánh giá theo kích thước bảng và tần suất thực tế. Danh sách ưu tiên tối ưu ở §5.

<details><summary>Q00–Q07 · Audit, webhook, stats</summary>

```text
Q00 · A · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM audit_logs WHERE action = ? AND target_type = ?
4 | 0 | 62 | SEARCH audit_logs USING INDEX idx_audit_logs_target (target_type=?)

Q01 · A · bind=4
EXPLAIN QUERY PLAN SELECT id, actor_user_id AS actorUserId, actor_role AS actorRole, action, target_type AS targetType, target_id AS targetId, before_json AS beforeJson, after_json AS afterJson, ip_prefix AS ipPrefix, request_id AS requestId, created_at AS createdAt FROM audit_logs WHERE action = ? AND target_type = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH audit_logs USING INDEX idx_audit_logs_target (target_type=?)
38 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q02 · W · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM webhook_logs WHERE outcome = ?
3 | 0 | 54 | SEARCH webhook_logs USING COVERING INDEX idx_webhook_logs_outcome (outcome=?)

Q03 · W · bind=3
EXPLAIN QUERY PLAN SELECT id, provider, event_id AS eventId, transaction_id AS transactionId, booking_code AS bookingCode, outcome, attempt, http_status AS httpStatus, error_code AS errorCode, request_id AS requestId, received_at AS receivedAt FROM webhook_logs WHERE outcome = ? ORDER BY received_at DESC, id DESC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH webhook_logs USING INDEX idx_webhook_logs_outcome (outcome=?)
44 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q04 · K · bind=0
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS total_revenue, SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count, SUM(CASE WHEN date(created_at, '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_count, SUM(CASE WHEN checked_in_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_in_count, COALESCE(SUM(CASE WHEN status = 'PAID' AND date(COALESCE(paid_at, created_at), '+7 hours') = date('now', '+7 hours') THEN total_amount ELSE 0 END), 0) AS today_paid_revenue, SUM(CASE WHEN status = 'PAID' AND date(COALESCE(paid_at, created_at), '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_paid_count, SUM(CASE WHEN checked_in_at IS NOT NULL AND date(checked_in_at, '+7 hours') = date('now', '+7 hours') THEN 1 ELSE 0 END) AS today_checkins FROM bookings
3 | 0 | 216 | SCAN bookings

Q05 · K · bind=0
EXPLAIN QUERY PLAN SELECT (SELECT COUNT(*) FROM payment_transactions WHERE resolved_at IS NULL AND (status IN ('LATE_PAYMENT_NEEDS_REFUND', 'UNDERPAID', 'OVERPAID_MATCHED', 'UNMATCHED') OR (status = 'RECEIVED' AND created_at < datetime('now', '-2 minutes')))) AS open_alerts, (SELECT COUNT(*) FROM payment_transactions WHERE resolved_at IS NULL AND status = 'RECEIVED' AND created_at < datetime('now', '-2 minutes')) AS stuck_received, (SELECT COUNT(*) FROM webhook_logs WHERE outcome IN ('REJECTED', 'ERROR', 'UNDERPAID_NEEDS_REFUND', 'LATE_PAYMENT_NEEDS_REFUND') AND received_at >= datetime('now', '-24 hours')) AS webhook_errors
1 | 0 | 0 | SCAN CONSTANT ROW
4 | 0 | 0 | SCALAR SUBQUERY 1
11 | 4 | 0 | MULTI-INDEX OR
12 | 11 | 0 | INDEX 1
40 | 12 | 82 | SEARCH payment_transactions USING INDEX idx_payment_tx_status_created (status=?)
46 | 11 | 0 | INDEX 2
61 | 46 | 50 | SEARCH payment_transactions USING INDEX idx_payment_transactions_status (status=? AND created_at<?)
78 | 0 | 0 | SCALAR SUBQUERY 2
84 | 78 | 50 | SEARCH payment_transactions USING INDEX idx_payment_transactions_status (status=? AND created_at<?)
107 | 0 | 0 | SCALAR SUBQUERY 3
112 | 107 | 66 | SEARCH webhook_logs USING COVERING INDEX idx_webhook_logs_outcome (outcome=? AND received_at>?)

Q06 · K · bind=1
EXPLAIN QUERY PLAN SELECT date(COALESCE(paid_at, created_at), '+7 hours') AS vn_date, COALESCE(SUM(CASE WHEN status = 'PAID' THEN total_amount ELSE 0 END), 0) AS paid_revenue, SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count, SUM(CASE WHEN status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_count FROM bookings WHERE status IN ('PAID', 'REFUNDED') AND date(COALESCE(paid_at, created_at), '+7 hours') >= ? GROUP BY vn_date
7 | 0 | 71 | SEARCH bookings USING INDEX idx_bookings_status_exp (status=?)
31 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY

Q07 · K · bind=0
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, m.name AS movie_name, c.name AS cinema_name, s.show_date, s.show_time, b.total_amount, b.status, b.checked_in_at, b.created_at FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id ORDER BY b.created_at DESC LIMIT 10
11 | 0 | 223 | SCAN b USING INDEX idx_bookings_created_at
14 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
19 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
24 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
```

</details>

<details><summary>Q08–Q30 · Đơn, chi tiết và export</summary>

```text
Q08 · O status · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.status = ?
10 | 0 | 61 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
17 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
22 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
26 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
30 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
34 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q09 · O status · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN b.status = 'PENDING' AND b.expires_at > datetime('now') THEN 1 ELSE 0 END) AS pending_c, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_c, SUM(CASE WHEN b.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_c, SUM(CASE WHEN b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')) THEN 1 ELSE 0 END) AS expired_c, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_c FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id
9 | 0 | 217 | SCAN b
11 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
16 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
20 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
24 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
28 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q10 · O status · bind=3
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.status = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
20 | 0 | 62 | SEARCH b USING INDEX idx_bookings_status_created_at (status=?)
27 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
32 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
37 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
42 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
47 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q11 · O status · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q12 · O GLX · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.booking_code = ?
10 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_2 (booking_code=?)
17 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
22 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
26 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
30 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
34 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q13 · O GLX · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN b.status = 'PENDING' AND b.expires_at > datetime('now') THEN 1 ELSE 0 END) AS pending_c, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_c, SUM(CASE WHEN b.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_c, SUM(CASE WHEN b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')) THEN 1 ELSE 0 END) AS expired_c, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_c FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.booking_code = ?
10 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_2 (booking_code=?)
17 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
22 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
26 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
30 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
34 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q14 · O GLX · bind=3
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.booking_code = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
20 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_2 (booking_code=?)
27 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
32 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
37 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
42 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
47 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q15 · O GLX · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q16 · O phone · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?
18 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
25 | 0 | 61 | SEARCH b USING INDEX idx_bookings_user (user_id=?)
31 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
36 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
40 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
44 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)

Q17 · O phone · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN b.status = 'PENDING' AND b.expires_at > datetime('now') THEN 1 ELSE 0 END) AS pending_c, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_c, SUM(CASE WHEN b.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_c, SUM(CASE WHEN b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')) THEN 1 ELSE 0 END) AS expired_c, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_c FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?
18 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
25 | 0 | 61 | SEARCH b USING INDEX idx_bookings_user (user_id=?)
31 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
36 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
40 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
44 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)

Q18 · O phone · bind=3
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
27 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
34 | 0 | 61 | SEARCH b USING INDEX idx_bookings_user (user_id=?)
40 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
45 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
50 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
55 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
107 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q19 · O phone · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q20 · O date · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.created_at >= ? AND b.created_at < ?
10 | 0 | 163 | SEARCH b USING INDEX idx_bookings_created_at (created_at>? AND created_at<?)
20 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
25 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
29 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
33 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
37 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q21 · O date · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN b.status = 'PENDING' AND b.expires_at > datetime('now') THEN 1 ELSE 0 END) AS pending_c, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_c, SUM(CASE WHEN b.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_c, SUM(CASE WHEN b.status = 'EXPIRED' OR (b.status = 'PENDING' AND b.expires_at <= datetime('now')) THEN 1 ELSE 0 END) AS expired_c, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_c FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.created_at >= ? AND b.created_at < ?
10 | 0 | 163 | SEARCH b USING INDEX idx_bookings_created_at (created_at>? AND created_at<?)
20 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
25 | 0 | 44 | SEARCH m USING COVERING INDEX sqlite_autoindex_movies_1 (id=?)
29 | 0 | 44 | SEARCH c USING COVERING INDEX sqlite_autoindex_cinemas_1 (id=?)
33 | 0 | 44 | SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)
37 | 0 | 44 | SEARCH u USING COVERING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q22 · O date · bind=4
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.created_at >= ? AND b.created_at < ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
20 | 0 | 163 | SEARCH b USING INDEX idx_bookings_created_at (created_at>? AND created_at<?)
30 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
35 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
40 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
45 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
50 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN
109 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q23 · O details · bind=1
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.checkin_note, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id WHERE b.booking_code = upper(?) LIMIT 1
14 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_2 (booking_code=?)
23 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
28 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
33 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
38 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
43 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Q24 · O details · bind=1
EXPLAIN QUERY PLAN SELECT seat_code, price FROM booking_seats WHERE booking_id = ?
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q25 · O details · bind=1
EXPLAIN QUERY PLAN SELECT c.name, bc.quantity, bc.unit_price FROM booking_combos bc INNER JOIN combos c ON c.id = bc.combo_id WHERE bc.booking_id = ?
5 | 0 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)
12 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_combos_1 (id=?)

Q26 · O details · bind=1
EXPLAIN QUERY PLAN SELECT id, sepay_tx_id, amount, expected_amount, discrepancy_amount, status, created_at, resolved_at FROM payment_transactions WHERE booking_id = ? ORDER BY created_at DESC
4 | 0 | 62 | SEARCH payment_transactions USING INDEX idx_payment_tx_booking_created (booking_id=?)

Q27 · O details · bind=1
EXPLAIN QUERY PLAN SELECT id, delta, type, created_at FROM stars_ledger WHERE booking_id = ? ORDER BY created_at DESC
4 | 0 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_booking_created (booking_id=?)

Q28 · O CSV · bind=1
EXPLAIN QUERY PLAN SELECT attempts, reset_at FROM auth_rate_limits WHERE rate_key = ? LIMIT 1
4 | 0 | 39 | SEARCH auth_rate_limits USING INDEX sqlite_autoindex_auth_rate_limits_1 (rate_key=?)

Q29 · O CSV · bind=0
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id ORDER BY b.created_at DESC, b.id DESC LIMIT 2001
15 | 0 | 223 | SCAN b USING INDEX idx_bookings_created_at
18 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
23 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
28 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
33 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
38 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN
97 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q30 · O CSV · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)
```

</details>

<details><summary>Q31–Q36 · Doanh thu</summary>

```text
Q31 · R · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS paid_tickets, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bs.price), 0) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS ticket_sub, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bc.quantity * bc.unit_price), 0) FROM booking_combos bc WHERE bc.booking_id = b.id) ELSE 0 END), 0) AS combo_sub, COALESCE(SUM(CASE WHEN b.status = 'REFUNDED' THEN b.total_amount ELSE 0 END), 0) AS refunded_amt, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.voucher_discount ELSE 0 END), 0) AS voucher_disc, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.stars_discount ELSE 0 END), 0) AS stars_disc FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id WHERE b.status IN ('PAID', 'REFUNDED') AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?
5 | 0 | 71 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
32 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?)
51 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
56 | 51 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
74 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
80 | 74 | 62 | SEARCH bs USING INDEX idx_booking_seats_booking_id (booking_id=?)
102 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
108 | 102 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)

Q32 · R · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(p.amount), 0) AS actual_received, COALESCE(SUM(CASE WHEN p.status = 'OVERPAID_MATCHED' THEN p.discrepancy_amount ELSE 0 END), 0) AS overpaid_diff FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN showtimes s ON s.id = b.showtime_id WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED') AND p.created_at >= ? AND p.created_at < ?
7 | 0 | 59 | SEARCH p USING INDEX idx_payment_tx_status_created (status=? AND created_at>? AND created_at<?)
31 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
39 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?) LEFT-JOIN

Q33 · R · bind=2
EXPLAIN QUERY PLAN SELECT date(COALESCE(b.paid_at, b.created_at), '+7 hours') AS vn_date, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id WHERE b.status IN ('PAID', 'REFUNDED') AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? GROUP BY vn_date
8 | 0 | 71 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
35 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?)
39 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY

Q34 · R · bind=2
EXPLAIN QUERY PLAN SELECT date(p.created_at, '+7 hours') AS vn_date, COALESCE(SUM(p.amount), 0) AS actual_received FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN showtimes s ON s.id = b.showtime_id WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED') AND p.created_at >= ? AND p.created_at < ? GROUP BY vn_date
10 | 0 | 59 | SEARCH p USING INDEX idx_payment_tx_status_created (status=? AND created_at>? AND created_at<?)
34 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
42 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?) LEFT-JOIN
49 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY

Q35 · R · bind=2
EXPLAIN QUERY PLAN SELECT s.cinema_id, c.name AS cinema_name, COALESCE(SUM(b.total_amount), 0) AS revenue, COUNT(*) AS orders_count, COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_count FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN cinemas c ON c.id = s.cinema_id WHERE b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? GROUP BY s.cinema_id, c.name ORDER BY revenue DESC
12 | 0 | 61 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
35 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY
58 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
63 | 58 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
104 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q36 · R · bind=2
EXPLAIN QUERY PLAN SELECT s.movie_id, m.name AS movie_name, COALESCE(SUM(b.total_amount), 0) AS revenue, COUNT(*) AS orders_count, COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_count FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id WHERE b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? GROUP BY s.movie_id, m.name ORDER BY revenue DESC
12 | 0 | 61 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
35 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY
58 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
63 | 58 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
104 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY
```

</details>

<details><summary>Q37–Q42 · Phim, lịch và overlap</summary>

```text
Q37 · M · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM movies m WHERE m.is_ended = 0 AND m.status = ? AND m.is_featured = ?
3 | 0 | 52 | SEARCH m USING COVERING INDEX idx_movies_status_featured (status=? AND is_ended=? AND is_featured=?)

Q38 · M · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN is_ended = 0 AND status = 'showing' THEN 1 ELSE 0 END) AS showing_c, SUM(CASE WHEN is_ended = 0 AND status = 'comingSoon' THEN 1 ELSE 0 END) AS coming_c, SUM(CASE WHEN is_ended = 1 THEN 1 ELSE 0 END) AS ended_c, SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS feat_c FROM movies
3 | 0 | 211 | SCAN movies USING COVERING INDEX idx_movies_status_featured

Q39 · M · bind=4
EXPLAIN QUERY PLAN SELECT m.id, m.slug, m.name, m.age, m.duration, m.start_date, m.status, m.is_ended, m.is_featured, m.image_portrait, m.image_landscape, m.trailer, m.description, (SELECT COUNT(*) FROM showtimes s WHERE s.movie_id = m.id AND s.status = 'OPEN') AS open_showtimes FROM movies m WHERE m.is_ended = 0 AND m.status = ? AND m.is_featured = ? ORDER BY m.is_featured DESC, m.start_date DESC, m.id DESC LIMIT ? OFFSET ?
10 | 0 | 59 | SEARCH m USING INDEX idx_movies_status_featured (status=? AND is_ended=? AND is_featured=?)
37 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
42 | 37 | 55 | SEARCH s USING COVERING INDEX idx_showtimes_lookup (movie_id=?)
70 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q40 · S · bind=4
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM showtimes s WHERE s.room_id = ? AND s.show_date >= ? AND s.show_date <= ? AND s.status = ?
3 | 0 | 46 | SEARCH s USING COVERING INDEX idx_showtimes_status_room_date (status=? AND room_id=? AND show_date>? AND show_date<?)

Q41 · S · bind=6
EXPLAIN QUERY PLAN SELECT s.id, s.movie_id, m.name AS movie_name, s.cinema_id, c.name AS cinema_name, s.room_id, r.name AS room_name, s.show_date, s.show_time, s.format, s.status, s.base_price, s.vip_price, s.sweetbox_price, r.rows_count, r.cols_count, (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id WHERE bs.showtime_id = s.id AND b.status = 'PAID') AS sold_seats, (SELECT COUNT(*) FROM booking_seats bs INNER JOIN bookings b ON b.id = bs.booking_id WHERE bs.showtime_id = s.id AND b.status = 'PENDING' AND b.expires_at > datetime('now')) AS pending_seats FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id WHERE s.room_id = ? AND s.show_date >= ? AND s.show_date <= ? AND s.status = ? ORDER BY s.show_date DESC, s.show_time DESC, s.id DESC LIMIT ? OFFSET ?
16 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
22 | 0 | 49 | SEARCH s USING INDEX idx_showtimes_room_slot (room_id=? AND show_date>? AND show_date<?)
36 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
41 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
64 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
72 | 64 | 62 | SEARCH bs USING INDEX idx_booking_seats_showtime (showtime_id=?)
78 | 64 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?)
93 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
101 | 93 | 50 | SEARCH b USING INDEX idx_bookings_status_exp (status=? AND expires_at>?)
112 | 93 | 62 | SEARCH bs USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q42 · X · bind=0
EXPLAIN QUERY PLAN SELECT s.id, s.room_id, r.name AS room_name, c.name AS cinema_name, s.show_date, s.show_time, m.duration, (SELECT COUNT(*) FROM bookings b WHERE b.showtime_id = s.id AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))) AS active_bookings FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN rooms r ON r.id = s.room_id INNER JOIN cinemas c ON c.id = s.cinema_id WHERE s.status = 'OPEN' ORDER BY s.room_id, s.show_date, s.show_time, s.id
10 | 0 | 62 | SEARCH s USING INDEX idx_showtimes_status_room_date (status=?)
15 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
20 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
25 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
38 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
43 | 38 | 54 | SEARCH b USING COVERING INDEX idx_bookings_showtime_status_exp (showtime_id=?)
```

</details>

<details><summary>Q43–Q51 · Danh sách người dùng</summary>

```text
Q43 · U role · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE u.role = ? AND u.is_active = 1
3 | 0 | 54 | SEARCH u USING COVERING INDEX idx_users_role_active_created (role=? AND is_active=?)

Q44 · U role · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q45 · U role · bind=5
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE u.role = ? AND u.is_active = 1 ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
10 | 0 | 61 | SEARCH u USING INDEX idx_users_role_active_created (role=? AND is_active=?)
29 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
35 | 29 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_exp (user_id=?)
59 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
65 | 59 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
91 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
96 | 91 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)

Q46 · U email · bind=3
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE (lower(u.email) LIKE ? OR lower(u.name) LIKE ? OR u.phone LIKE ?)
3 | 0 | 216 | SCAN u

Q47 · U email · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q48 · U email · bind=7
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE (lower(u.email) LIKE ? OR lower(u.name) LIKE ? OR u.phone LIKE ?) ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
9 | 0 | 216 | SCAN u
37 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
43 | 37 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_exp (user_id=?)
67 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
73 | 67 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
99 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
104 | 99 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)
119 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q49 · U phone · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?
8 | 0 | 43 | SEARCH u USING COVERING INDEX idx_users_phone_unique (phone=?)

Q50 · U phone · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q51 · U phone · bind=5
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ? ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
15 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
33 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
39 | 33 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_exp (user_id=?)
63 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
69 | 63 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
95 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
100 | 95 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)
```

</details>

<details><summary>Q52–Q63 · Chi tiết người dùng</summary>

```text
Q52 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.gender, u.birth_date, u.role, u.is_active FROM sessions s INNER JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > datetime('now') LIMIT 1
6 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_sessions_2 (token_hash=?)
18 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?)

Q53 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
4 | 0 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_exp (user_id=?)

Q54 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(total_amount), 0) AS total FROM bookings WHERE user_id = ? AND status = 'PAID' AND COALESCE(paid_at, created_at) >= ? AND COALESCE(paid_at, created_at) < ?
4 | 0 | 61 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)

Q55 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT id, email, phone, name, gender, birth_date, role, is_active, disabled_at, disabled_reason, created_at FROM users WHERE id = ? LIMIT 1
4 | 0 | 39 | SEARCH users USING INDEX sqlite_autoindex_users_1 (id=?)

Q56 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
4 | 0 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_exp (user_id=?)

Q57 · U detail · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE((SELECT SUM(delta) FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))), 0) - COALESCE((SELECT SUM(stars_used) FROM bookings WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now')), 0) AS balance
1 | 0 | 0 | SCAN CONSTANT ROW
4 | 0 | 0 | SCALAR SUBQUERY 1
10 | 4 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_exp (user_id=?)
36 | 0 | 0 | SCALAR SUBQUERY 2
42 | 36 | 50 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=? AND expires_at>?)

Q58 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(total_amount), 0) AS total FROM bookings WHERE user_id = ? AND status = 'PAID' AND COALESCE(paid_at, created_at) >= ? AND COALESCE(paid_at, created_at) < ?
4 | 0 | 61 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)

Q59 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, m.name AS movie_name, m.image_portrait AS movie_poster, c.name AS cinema_name, c.address AS cinema_address, r.name AS room_name, s.show_date, s.show_time, s.format, b.total_amount, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, b.voucher_code, b.checked_in_at, b.expires_at, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, b.seat_snapshot, b.qr_token, b.created_at FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id LEFT JOIN rooms r ON r.id = s.room_id WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
18 | 0 | 61 | SEARCH b USING INDEX idx_bookings_user (user_id=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
35 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
40 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?) LEFT-JOIN
98 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q60 · U detail · bind=2
EXPLAIN QUERY PLAN SELECT sl.id, sl.booking_id, b.booking_code, sl.delta, sl.type, sl.idempotency_key, sl.expires_at, sl.created_at, sl.description FROM stars_ledger sl LEFT JOIN bookings b ON b.id = sl.booking_id WHERE sl.user_id = ? ORDER BY sl.created_at DESC, sl.rowid DESC LIMIT ?
9 | 0 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)
16 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
54 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q61 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT code, value, min_order, max_usage, used_count, valid_to FROM vouchers WHERE owner_user_id = ? ORDER BY rowid DESC
4 | 0 | 62 | SEARCH vouchers USING INDEX idx_vouchers_owner (owner_user_id=?)

Q62 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q63 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT bc.booking_id, cb.name, bc.quantity FROM booking_combos bc INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id IN (?)
5 | 0 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)
12 | 0 | 46 | SEARCH cb USING INDEX sqlite_autoindex_combos_1 (id=?)
```

</details>

<details><summary>Q64–Q68 · CMS</summary>

```text
Q64 · B · bind=0
EXPLAIN QUERY PLAN SELECT id, title, image_url, link_url, sort_order, is_active FROM banners ORDER BY sort_order ASC, id ASC
3 | 0 | 216 | SCAN banners
14 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q65 · P · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM promotions WHERE is_active = ?
3 | 0 | 54 | SEARCH promotions USING COVERING INDEX idx_promotions_active (is_active=?)

Q66 · P · bind=3
EXPLAIN QUERY PLAN SELECT id, slug, name, image_landscape, summary, content, valid_from, valid_to, is_active FROM promotions WHERE is_active = ? ORDER BY is_active DESC, name ASC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH promotions USING INDEX idx_promotions_active (is_active=?)
42 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q67 · C · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM articles WHERE category = ? AND is_active = ?
4 | 0 | 62 | SEARCH articles USING INDEX idx_articles_cat_created (category=?)

Q68 · C · bind=4
EXPLAIN QUERY PLAN SELECT id, slug, category, title, image, summary, content, is_active, created_at FROM articles WHERE category = ? AND is_active = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH articles USING INDEX idx_articles_cat_created (category=?)
```

</details>

### 4.4. Audit, bảo vệ dữ liệu và webhook

**Ma trận thao tác thành công.** Gọi qua Hono cùng bộ dữ liệu khởi tạo lại cho từng họ IP. Theo dõi mảng statement gửi vào db.batch, kiểm tra sự có mặt của lệnh thay đổi và lệnh ghi audit trong cùng batch, đọc lại bảng sau từng request. 28/28 cặp method/path ghi Admin có mặt. Mỗi lượt gồm 38 nhánh, 37 lần ghi trong batch và 1 lần xuất có audit riêng. GET export chờ ghi xong bằng .run() trước khi trả Response ở `H/adminOrderRoutes.ts:79–89`. Hai cột gộp bên phải là action quan sát được và số dòng mới trên từng DB.

| Thao tác sau /api | HTTP | Số câu trong batch | Action | Log IPv4 / IPv6 |
|---|---:|---:|---|---:|
| POST `/admin/movies`  | 201 | 2 | MOVIE_CREATED | 1 / 1 |
| PATCH `/admin/movies/:id`  | 200 | 2 | MOVIE_UPDATED | 1 / 1 |
| POST `/admin/cinemas`  | 201 | 2 | CINEMA_CREATED | 1 / 1 |
| PATCH `/admin/cinemas/:id`  | 200 | 2 | CINEMA_UPDATED | 1 / 1 |
| POST `/admin/rooms`  | 201 | 2 | ROOM_CREATED | 1 / 1 |
| PATCH `/admin/rooms/:id`  | 200 | 2 | ROOM_UPDATED | 1 / 1 |
| POST `/admin/showtimes`  | 201 | 2 | SHOWTIME_CREATED | 1 / 1 |
| PATCH `/admin/showtimes/:id/status`  | 200 | 2 | SHOWTIME_STATUS_UPDATED | 1 / 1 |
| POST `/admin/showtimes/batch`  | 201 | 3 | SHOWTIMES_BATCH_CREATED | 1 / 1 |
| POST `/admin/showtimes/cleanup-overlaps`  | 200 | 2 | SHOWTIMES_OVERLAP_CLEANED | 1 / 1 |
| POST `/admin/vouchers`  | 201 | 2 | VOUCHER_CREATED | 1 / 1 |
| PATCH `/admin/vouchers/:code`  | 200 | 2 | VOUCHER_TOGGLED | 1 / 1 |
| POST `/admin/cms/banners`  | 201 | 2 | CMS_BANNER_CREATED | 1 / 1 |
| PATCH `/admin/cms/banners/:id` off | 200 | 2 | CMS_BANNER_UPDATED | 1 / 1 |
| PATCH `/admin/cms/banners/:id` on | 200 | 2 | CMS_BANNER_UPDATED | 1 / 1 |
| DELETE `/admin/cms/banners/:id`  | 200 | 2 | CMS_BANNER_DELETED | 1 / 1 |
| POST `/admin/cms/articles`  | 201 | 2 | CMS_ARTICLE_CREATED | 1 / 1 |
| PATCH `/admin/cms/articles/:id` off | 200 | 2 | CMS_ARTICLE_UPDATED | 1 / 1 |
| PATCH `/admin/cms/articles/:id` on | 200 | 2 | CMS_ARTICLE_UPDATED | 1 / 1 |
| POST `/admin/cms/promotions`  | 201 | 2 | CMS_PROMOTION_CREATED | 1 / 1 |
| PATCH `/admin/cms/promotions/:id` off | 200 | 2 | CMS_PROMOTION_UPDATED | 1 / 1 |
| PATCH `/admin/cms/promotions/:id` on | 200 | 2 | CMS_PROMOTION_UPDATED | 1 / 1 |
| POST `/admin/combos`  | 201 | 2 | COMBO_CREATED | 1 / 1 |
| PATCH `/admin/combos/:id` off | 200 | 2 | COMBO_UPDATED | 1 / 1 |
| PATCH `/admin/combos/:id` on | 200 | 2 | COMBO_UPDATED | 1 / 1 |
| GET `/admin/orders/export`  | 200 | Riêng | ORDERS_EXPORTED | 1 / 1 |
| POST `/admin/checkin` QR | 200 | 2 | QR_CHECKIN | 1 / 1 |
| POST `/admin/checkin` manual | 200 | 2 | MANUAL_CHECKIN | 1 / 1 |
| POST `/admin/orders/:code/refund`  | 200 | 4 | ADMIN_BOOKING_REFUNDED | 1 / 1 |
| POST `/admin/orders/:code/cancel`  | 200 | 3 | ADMIN_BOOKING_CANCELLED | 1 / 1 |
| POST `/bookings/:code/cancel`  | 200 | 3 | ADMIN_BOOKING_CANCELLED | 1 / 1 |
| POST `/admin/payment-alerts/:id/resolve` close | 200 | 3 | PAYMENT_ALERT_RESOLVED | 1 / 1 |
| POST `/admin/payment-alerts/:id/resolve` refund | 200 | 6 | BOOKING_REFUNDED | 1 / 1 |
| PATCH `/admin/users/:id/status` lock | 200 | 3 | USER_DISABLED | 1 / 1 |
| PATCH `/admin/users/:id/status` unlock | 200 | 2 | USER_ENABLED | 1 / 1 |
| PATCH `/admin/users/:id/role`  | 200 | 3 | USER_ROLE_CHANGED | 1 / 1 |
| POST `/admin/users/:id/stars-adjust` 20 | 201 | 2 | USER_STARS_ADJUSTED | 1 / 1 |
| POST `/admin/users/:id/stars-adjust` -20 | 201 | 2 | USER_STARS_ADJUSTED | 1 / 1 |

- **Mẫu chuẩn.** Mỗi DB có 38 audit mới, 38/38 prefix đúng với IPv4 /24 hoặc IPv6 /48 của mẫu. Mỗi DB có 11 ghi nhận chứa cả [REDACTED_EMAIL] và [REDACTED_PHONE], gồm cả trừ điểm. 0 dấu vết QR thô hoặc marker nhạy cảm của fixture. I10=0 cho cả hai. Các kết quả này chỉ chứng minh nhánh thành công. Hai phản ví dụ về log khi không thực hiện đủ thao tác ở §3.3 và §4.2.
- **Độ sâu và định dạng.** Object lồng sâu 8 mức dừng ở `[TRUNCATED]`, loại bỏ 8 khóa thử nhạy cảm. Ở lượt riêng POST stars-adjust trả 201, bản ghi còn số có khoảng cách và dạng quốc tế +84. IP tài liệu `2001:db8::7` bị ghi thành `2001:db8:7::/48`, mang theo phần host. Prefix đúng là `2001:db8::/48`. Xem `R/auditLogRepository.ts:3–5,19–42`.
- **ID webhook.** Ký tự @, khoảng trắng ở giữa và chuỗi chỉ có khoảng trắng đều 400 VALIDATION_ERROR. Chuỗi `" padded "` trả 200 vì trim trước khi regex tại `functions/api/services/sepayPayload.ts:5–7`. Không đạt yêu cầu từ chối mọi khoảng trắng của giá trị gốc.
- **SePay lỗi có kiểm soát.** TEMP TRIGGER chặn ghi Stars khi quyết toán cho HTTP 500 INTERNAL_ERROR. webhook_logs chứa outcome=ERROR, http_status=500, error_code=INTERNAL_ERROR, request_id khớp request. Giao dịch còn RECEIVED. Gửi lại cùng payload khi bỏ lỗi cho 200, giao dịch MATCHED, đơn PAID, thứ tự log ERROR → MATCHED. Với đơn quá hạn được chuyển thiếu tiền, HTTP 200, payment_transactions.status và webhook_logs.outcome đều LATE_PAYMENT_NEEDS_REFUND. Xem `H/webhooks.ts:47–89`. **NOT VERIFIED** tình huống DB mất kết nối hoàn toàn hoặc gửi tiền thực.

**PATCH từng phần và đường dẫn media**

| Đối tượng có đủ dữ liệu trước PATCH | Cột ngoài is_active được so | Tắt, bật lại | Chênh lệch ở mỗi lượt | Trường thử URL POST và PATCH | Phản hồi chặn |
|---|---:|---|---|---|---|
| Banner | 5 | 200, 200 | 0, 0 | imageUrl, linkUrl | 12/12 |
| Article | 11 | 200, 200 | 0, 0 | thumbnailUrl | 6/6 |
| Promotion | 8 | 200, 200 | 0, 0 | imageUrl | 6/6 |
| Combo | 5 | 200, 200 | 0, 0 | — | — |

Mỗi bộ IP so 29 cột × 2 lượt, 58/58 khớp, is_active đi qua 0 rồi 1. Bao gồm nội dung, mô tả, ảnh, link, thứ tự, loại và giá tùy bảng. Với từng trường URL, thử ba scheme `javascript:`, `data:text/html`, `vbscript:` trên cả POST và PATCH, **24/24 trả 400 INVALID_MEDIA_URL**. Nguồn `H/adminCmsRoutes.ts:27–54,67–76,88–96,103–113`, `H/adminCatalogRoutes.ts:30–39,83–90`. Rà toàn src chỉ thấy một dangerouslySetInnerHTML tại `src/pages/MovieDetailPage.tsx:129` đi qua DOMPurify ở `src/shared/lib/sanitizeHtml.ts:4`.

### 4.5. Mười bất biến dữ liệu

Số đếm dưới đây là số vi phạm theo SQL đã chạy. I1 kiểm đơn PAID thiếu ghế, I2 ghế chưa giải phóng, I3 ghế trùng, I4 số dư khả dụng âm trước kẹp, I5 vượt quota, I6 QR/giao dịch khớp đơn, I7 phòng khác rạp, I8 trùng bộ phòng/ngày/giờ, I9 lịch sử Stars và I10 dấu hiệu PII/secret trong các cột được quét.

| Trạng thái | I1 | I2 | I3 | I4 | I5 | I6 | I7 | I8 | I9a | I9b | I10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Đơn PAID ban đầu | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sau hoàn 200, EARN +3 và REFUND −3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Đối chứng sai có chủ đích trên RAM | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| Dữ liệu lớn dùng cho list/export | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| D1 local E2E sau dọn | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| D1 local mặc định sau dọn | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

I9a đếm EARN/REDEEM gắn đơn thiếu dấu vết từng PAID. I9b kiểm từng nhóm đơn REFUNDED và user có EARN/REFUND, yêu cầu đúng một REFUND và tổng bằng 0. Chèn EARN cho PENDING chưa từng trả tiền và đổi bút toán hoàn thành −2 thay cho −3 làm hai bộ đếm cùng tăng đúng 1. I9b không chứng minh việc hoàn mọi loại quyền lợi. I8 chỉ phát hiện cùng giờ bắt đầu, nên phải kiểm thêm giao khoảng ở §4.2. I10 là phép dò mẫu văn bản, không đủ chứng minh sạch mọi định dạng PII. Phản ví dụ ở §4.4 vẫn tính là lỗi.

<details><summary>SQL nguyên văn cho I1–I10, gồm I9a và I9b</summary>

```sql
SELECT
 (SELECT count(*) FROM bookings b WHERE status='PAID' AND NOT EXISTS (SELECT 1 FROM booking_seats WHERE booking_id=b.id)) i1,
 (SELECT count(*) FROM booking_seats s JOIN bookings b ON b.id=s.booking_id WHERE b.status IN ('CANCELLED','EXPIRED','REFUNDED')) i2,
 (SELECT count(*) FROM (SELECT s.showtime_id,s.seat_code FROM booking_seats s JOIN bookings b ON b.id=s.booking_id WHERE b.status IN ('PAID','PENDING') GROUP BY s.showtime_id,s.seat_code HAVING count(*)>1)) i3,
 (SELECT count(*) FROM users u WHERE COALESCE((SELECT sum(delta) FROM stars_ledger WHERE user_id=u.id AND (expires_at IS NULL OR expires_at>datetime('now'))),0)<COALESCE((SELECT sum(stars_used) FROM bookings WHERE user_id=u.id AND status='PENDING' AND expires_at>datetime('now')),0)) i4,
 (SELECT count(*) FROM vouchers WHERE max_usage>0 AND used_count>max_usage) i5,
 (SELECT count(*) FROM bookings b WHERE status='PAID' AND (coalesce(qr_token,'')='' OR NOT EXISTS(SELECT 1 FROM payment_transactions p WHERE p.booking_id=b.id AND p.status IN ('MATCHED','OVERPAID_MATCHED') AND (b.paid_transaction_id IS NULL OR b.paid_transaction_id=p.id)))) i6,
 (SELECT count(*) FROM showtimes s JOIN rooms r ON r.id=s.room_id WHERE s.cinema_id<>r.cinema_id) i7,
 (SELECT count(*) FROM (SELECT room_id,show_date,show_time FROM showtimes GROUP BY 1,2,3 HAVING count(*)>1)) i8,
 (SELECT count(*) FROM stars_ledger l LEFT JOIN bookings b ON b.id=l.booking_id WHERE l.booking_id IS NOT NULL AND type IN ('EARN','REDEEM') AND COALESCE(b.status,'')<>'PAID' AND b.paid_at IS NULL AND b.paid_transaction_id IS NULL AND NOT EXISTS(SELECT 1 FROM payment_transactions p WHERE p.booking_id=l.booking_id AND p.status IN ('MATCHED','OVERPAID_MATCHED'))) i9a,
 (SELECT count(*) FROM (SELECT l.booking_id,l.user_id FROM stars_ledger l JOIN bookings b ON b.id=l.booking_id WHERE b.status='REFUNDED' AND l.type IN ('EARN','REFUND') GROUP BY l.booking_id,l.user_id HAVING sum(l.delta)<>0 OR sum(l.type='REFUND')<>1)) i9b,
 (SELECT count(*) FROM (SELECT coalesce(before_json,'')||coalesce(after_json,'')||coalesce(ip_prefix,'') v FROM audit_logs UNION ALL SELECT coalesce(event_id,'')||coalesce(transaction_id,'')||coalesce(error_code,'') FROM webhook_logs) WHERE v LIKE '%@%' OR v GLOB '*0[1-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]*' OR lower(v) LIKE '%token%' OR lower(v) LIKE '%password%' OR lower(v) LIKE '%secret%' OR lower(v) LIKE '%cookie%' OR lower(v) LIKE '%apikey%') i10
```

</details>

### 4.6. Mã nguồn, hợp đồng lỗi và giao diện

#### Kiểm kê tại mốc Git ban đầu

Đếm dòng trên toàn bộ danh sách 428 tệp tracked, áp trần riêng cho 351 tệp TS/TSX. 224 tệp .ts gồm 94 backend, 80 src, 27 kiểm thử, 2 cấu hình, 21 E2E. 127 tệp .tsx thuộc src. Tệp test mới ngoài Git xuất hiện giữa phiên được Vitest thu thập ở các lượt sau, không cộng vào số tracked ban đầu.

| Kiểm tra | Số đo |
|---|---|
| .ts > 120 dòng | 0. Đỉnh 120 tại `T/payments.test.ts:120`, `R/adminMovieRepository.ts:120`, `src/features/booking-flow/model/useBookingFlowSync.ts:120` |
| .tsx > 150 dòng | 0. Đỉnh 150 tại `U/orders/AdminOrdersView.tsx:150`, `src/features/auth/ui/MemberTicketsTab.tsx:150`, `src/shared/ui/Modal.tsx:150` |
| any, @ts-ignore, @ts-expect-error | 0, 0, 0 trong TS/TSX |
| transition-all, 100vh, window.alert/confirm/prompt | 0 lần khớp trong mã được quét |
| Biên import nội bộ | 697 cạnh, 0 sai chiều theo app → pages → features → shared và entrypoint feature |
| AdminShowtimeForm.tsx | 0 đường dẫn trong danh sách tracked |
| console.log trong nguồn kiểm thử | 1 tại `e2e/helpers/browser.ts:48`, dùng ghi Browser guard. Kiểm bundle riêng ở §4.7 |
| Ngày trong kiểm thử Admin | `T/adminAuditAndWebhooks.test.ts:33–36` dùng date('now','+3 days') để tạo lịch. Voucher ở `T/adminAuditAndWebhooks.test.ts:21` vẫn ấn định năm 2026–2030 |

#### Hợp đồng lỗi và luồng UI

- **AST backend.** 192 vị trí new ApiError trong mã chạy, 84 mã literal duy nhất và một vị trí nhận biến tại `functions/api/lib/seatValidation.ts:7–12`. Lần theo giá trị mặc định INVALID_SEAT_CODE, `H/bookingWriteRoutes.ts:39` và lời gọi truyền INVALID_SEAT ở `H/seats.ts:74`. Trong 87 mục của src/shared/feedback/errorCatalog.ts có đủ 86/86 mã server, 0 thiếu, NETWORK_ERROR là mục phía client. Gọi mapper trên 86 mã không thấy mã thiếu. Có ánh xạ không đảm bảo mọi caller đặt đúng tham số.
- **Hono.** GET /api/admin/cms/promotions?limit=51 và /api/admin/cms/articles?limit=51 đều 400 INVALID_QUERY tiếng Việt. POST /api/admin/combos với `{}` trả 400 VALIDATION_ERROR, không có chuỗi tiếng Anh thô. Ngược lại bốn URL tương ứng orders, users, movies, showtimes cùng limit=51 đều 400 INVALID_QUERY kèm `Too big: expected number to be <=50`. Vị trí đưa thẳng issues[0].message ở `H/adminOrderRoutes.ts:44`, `H/adminUserRoutes.ts:46`, `H/adminMovieRoutes.ts:68`, `H/adminShowtimeRoutes.ts:54`.
- **UI.** Rà 45/45 tệp Admin. Trong 32 chỗ đọc .message có 29 qua mapper, 2 qua kết quả mapper và 1 đọc JSON để tạo lỗi CSV. Không thấy ép kiểu Error rồi đẩy thẳng lên toast. Dùng biểu thức constructor thật trích từ `U/orders/AdminOrdersView.tsx:47–55` với mã EXPORT_LIMIT_EXCEEDED cho “Vui lòng thử lại sau.”. Khi đặt tham số đúng như `src/shared/api/httpClient.ts:26–36`, trả “Vượt quá giới hạn 2.000 dòng xuất CSV. Vui lòng thu hẹp khoảng ngày.”. Xem `src/shared/feedback/errorMapper.ts:32–37`.
- **Thêm rạp.** Có nút, state mở form, submit, mutation và phản hồi tại `U/cinemas/AdminCinemasView.tsx:16,23,30–40,54,71–84`. POST Hono 201, một CINEMA_CREATED mỗi mẫu IP.
- **Voucher.** Có lọc scope trên client và PATCH maxUsage/validTo tại `U/AdminVoucherPanel.tsx:17,24,56–63,80–81,92,98–102`. Khi validTo=null, mở sửa điền hôm nay rồi submit gửi cả ngày khi chỉ sửa quota. Không có phân trang nếu gọi không tham số tại `H/adminCatalogRoutes.ts:56–60`.
- **E-Voucher.** Tab và render tại `U/users/AdminUserDetailModal.tsx:109,131–139` có code, discountValue, minOrder, expiresAt, isUsed, isExpired. Hono 200 trả đủ 6 tên cho voucher cá nhân đã tắt với expiresAt=null, isUsed=false, isExpired=false. Suy ra JSX chọn “Khả dụng”. Type client khai báo string ở `src/features/admin/api/adminUsersCmsApi.ts:13`, trong khi `R/starsRedeemRepository.ts:13,46–60` cho phép null và không trả trạng thái kích hoạt. Kiểm tra giá từ chối voucher tắt tại `functions/api/lib/voucherPricing.ts:20`.

#### Tám nhóm mutation và đồng bộ cache

Đối chiếu tiền tố queryKey trong một QueryClient. Ký hiệu admin biểu thị toàn bộ nhánh, gồm stats và audit-logs. Kiểm nguồn và các response bên trên, **NOT VERIFIED** thời lượng hiển thị dữ liệu cũ sau từng cú nhấp, giữa các phiên hoặc tab khác nhau.

| Nhóm | Invalidation thực tế | Phần cần kiểm lại | Nguồn |
|---|---|---|---|
| 1. Phim | admin + movies | movie-detail và lịch đang tham chiếu | `M/useAdminCatalogQueries.ts:27,33` |
| 2. Rạp và phòng | Rạp dùng admin + cinemas. Tạo phòng làm mới cinema-rooms và cinemas của Admin, sửa phòng chỉ cinema-rooms | Phòng thiếu admin/rooms, audit, stats, sơ đồ ghế. Tắt rạp thiếu showtimes public | `M/useAdminCatalogQueries.ts:42,48,62,69`, `M/useAdminQueries.ts:32` |
| 3. Lịch | Tạo đơn lẻ dùng admin + showtimes. Lô và đổi status dùng showtimes-paged + showtimes. Dọn dùng showtimes-paged + audit-logs | Lô/status thiếu audit, stats. Dọn thiếu lịch khách, stats và dữ liệu ghế liên quan | `M/useAdminCatalogQueries.ts:80,87,97`, `M/useAdminQueries.ts:57` |
| 4. Combo và voucher | Combo dùng admin + combos. Voucher chỉ admin | Cache voucher/thành viên nếu đổi khả dụng. Không thấy thiếu prefix danh sách combo | `M/useAdminCatalogQueries.ts:106,112`, `M/useAdminQueries.ts:65,74` |
| 5. Đơn hàng | Cancel và refund làm mới orders, order-detail, stats, revenue, audit-logs | users, user-detail, member, auth, booking-detail/status, showtime-seats | `M/useAdminOrdersQueries.ts:31–36,46–51` |
| 6. Soát vé và cảnh báo | Check-in dùng admin + member. Resolve dùng admin và thêm member, booking-detail/status, showtimes, showtime-seats, auth nếu refunded | Check-in không yêu cầu làm mới riêng booking-detail/status | `M/useAdminQueries.ts:46–48,87–90` |
| 7. Người dùng và Stars | Đổi trạng thái, quyền, Stars dùng admin | Không có member/auth trong nhánh này. Thu hồi phiên ở server đã đo riêng | `M/useAdminUsersCmsQueries.ts:34,41,48` |
| 8. CMS | admin + danh sách public tương ứng | article-detail và promotion-detail | `M/useAdminUsersCmsQueries.ts:57–100` |

Khóa độc lập ở `src/features/movie-catalog/model/useMovieQueries.ts:8,16,24`, `src/features/editorial-home/model/useEditorialData.ts:12,19,26,31`, `src/features/booking-flow/model/useBookingQueries.ts:16–19,64–67,78–81`. Mặc định staleTime là 5 phút tại `src/app/App.tsx:81`. Có ngoại lệ như ghế 10 giây và chi tiết/status đơn 0, nên không thể gán một độ trễ chung.

### 4.7. Typecheck, Vitest, build và Chromium

Thời gian theo đồng hồ bao lệnh, tính cả khởi động. Số trong cột kết quả là thời gian nội bộ nếu công cụ có in. Lượt chạy chẩn đoán được tách khỏi điều kiện phát hành mặc định.

| Lệnh | Exit | Thời gian | Kết quả |
|---|---:|---:|---|
| `npm run typecheck` | 0 | 26,154 s | tsc -p tsconfig.functions.json --noEmit |
| tsc strict trên e2e/ và playwright.config.ts | 0 | 5,801 s | Không diagnostic. Lệnh đầy đủ bên dưới |
| `npm run test` lượt đầu | 1 | 35,899 s | 16/23 file, 78/85 test, 7 timeout, Vitest 30,16 s |
| `npm run test` thử lại | 1 | 30,380 s | 22/24 file, 84/86 test, 2 timeout, Vitest 25,41 s |
| `npm run test` kiểm tra lại mặc định | 1 | 26,962 s | 22/24 file, 84/86 test, 2 timeout, Vitest 22,95 s |
| `npm run test -- --maxWorkers=1 --testTimeout=30000` | 0 | 80,384 s | 24/24 file, 86/86 test, Vitest 76,43 s |
| `npm run build` lần 1 | 0 | 35,772 s | Vite 11,94 s |
| `npm run build` lần 2 liên tiếp | 0 | 38,974 s | Vite 15,12 s |
| `npm run test:e2e` | 0 | 248,704 s | 6/6 Chromium, 1 worker, 0 retry |
| `node e2e/helpers/cleanupD1.mjs` sau kiểm tra độc lập | 0 | 4,812 s | 19/19 bộ đếm bằng 0, §6 |

```powershell
$files=(Get-ChildItem -LiteralPath e2e -Recurse -Filter *.ts).FullName; & .\node_modules\.bin\tsc.cmd --noEmit --strict --skipLibCheck --noUnusedLocals --noUnusedParameters --module esnext --moduleResolution bundler --target es2022 --types node $files playwright.config.ts
```

**Vitest mặc định FAIL.** Cùng lỗi `TestTimeoutError: Test timed out in 5000ms.` Ở lượt đầu, bảy tệp trong functions/api/__tests__/ là adminAuditAndWebhooks, adminCatalogPhase3, adminOrdersAndRevenue, adminUsersAndCmsPhase4, booking, paymentsPayload, postAuditStabilization (đuôi .test.ts). Hai lượt sau vẫn timeout ở `T/adminCatalogPhase3.test.ts:5` và `T/postAuditStabilization.test.ts:10`. Giữa các lần chạy, cây làm việc có thêm adminScriptsCrypto.test.ts (§6), tổng số case tăng một. Lượt chẩn đoán thay đồng thời số worker và thời hạn, chưa tách được ảnh hưởng từng biến. Không có cơ sở kết luận một assertion nghiệp vụ sai chỉ từ timeout.

<details><summary>Trích terminal Vitest mặc định cuối cùng và lượt chẩn đoán</summary>

```text
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  functions/api/__tests__/adminCatalogPhase3.test.ts > validates Phase 3 catalog CRUD, batch showtimes, overlap cleanup, RBAC and index plans
TestTimeoutError: Test timed out in 5000ms.
 FAIL  functions/api/__tests__/postAuditStabilization.test.ts > locks DB-01 clean-slate/upgrade 6307 showtimes + IAM-01/02 + CMS-01 + AUD/LOG/OPS/FIN/PAY/UX regressions
TestTimeoutError: Test timed out in 5000ms.
 Test Files  2 failed | 22 passed (24)
      Tests  2 failed | 84 passed (86)
   Duration  22.95s (tests 64%, import 24%, transform 9%, worker 1%, setup 1%)
EXIT 1 ms=26962

 Test Files  24 passed (24)
      Tests  86 passed (86)
   Duration  76.43s (tests 70%, import 26%, transform 3%, setup 1%, worker 1%)
EXIT 0 ms=80384
```

</details>

**Hai bản build.** Mỗi lần có 65 tệp dist, 52 asset, 51 JS, 22 tệp tên chứa Admin. Cùng 933.289 byte thô và 292.800 byte gzip cộng từng tệp theo phép đo bundle. 0 .map, 0 console.* và 0 debugger trong phần đầu ra được quét. SHA-256 trên tên tương đối sắp tăng dần + NUL + byte mỗi tệp của dist/assets.

| Lần | SHA-256 dist/assets |
|---|---|
| 1 | `6c4216ca7bbc7da76bebb9931fa55491cf8fc447c1a66f3922170760a80725e1` |
| 2 | `6c4216ca7bbc7da76bebb9931fa55491cf8fc447c1a66f3922170760a80725e1` |

**Chromium độc lập.** Worker tại 127.0.0.1:18792 với persistence .wrangler/e2e. Dùng browser context cục bộ, chặn service worker, thay ảnh ngoài bằng ảnh dự phòng và không gọi tài nguyên ngoài origin. Trên viewport 1440×900, / trả 200 với 13 JS, /booking trả 200 với 10 JS. Mỗi URL tải **0 JS Admin** theo tên chunk. Phép đo không loại trừ mã dùng chung trong chunk không có chữ Admin.

Ma trận bên dưới ghi **HTTP tài liệu / số pixel tràn ngang** từ documentElement.scrollWidth − innerWidth sau networkidle. 39/39 lần mở trực tiếp có AdminShellPage, chunk trang tương ứng, main có nội dung và tràn 0 px. Không phát hiện console error, pageerror hoặc response local ≥400 trong lượt độc lập này. Không kiểm tra mọi bảng cuộn bên trong hoặc mọi modal.

| Route | 1440×900 | 768×1024 | 390×844 | Page chunk |
|---|---:|---:|---:|---|
| `/admin/dashboard` | 200 / 0 | 200 / 0 | 200 / 0 | AdminDashboardPage |
| `/admin/orders` | 200 / 0 | 200 / 0 | 200 / 0 | AdminOrdersPage |
| `/admin/revenue` | 200 / 0 | 200 / 0 | 200 / 0 | AdminRevenuePage |
| `/admin/checkin` | 200 / 0 | 200 / 0 | 200 / 0 | AdminCheckinPage |
| `/admin/alerts` | 200 / 0 | 200 / 0 | 200 / 0 | AdminAlertsPage |
| `/admin/movies` | 200 / 0 | 200 / 0 | 200 / 0 | AdminMoviesPage |
| `/admin/cinemas` | 200 / 0 | 200 / 0 | 200 / 0 | AdminCinemasPage |
| `/admin/showtimes` | 200 / 0 | 200 / 0 | 200 / 0 | AdminShowtimesPage |
| `/admin/catalog` | 200 / 0 | 200 / 0 | 200 / 0 | AdminCatalogPage |
| `/admin/users` | 200 / 0 | 200 / 0 | 200 / 0 | AdminUsersPage |
| `/admin/cms` | 200 / 0 | 200 / 0 | 200 / 0 | AdminCmsPage |
| `/admin/webhooks` | 200 / 0 | 200 / 0 | 200 / 0 | AdminWebhooksPage |
| `/admin/audit` | 200 / 0 | 200 / 0 | 200 / 0 | AdminAuditPage |

Dashboard ban đầu light, nhấn đổi thành dark. Về / còn cv_admin_theme=dark trong localStorage nhưng có 0 phần tử data-admin-theme, body vẫn bg-white. Trước và sau khi mở AdminActivityDrawer trên dashboard, số response audit-logs/webhook-logs tăng 0 → 2. Đối chiếu `U/AdminActivityDrawer.tsx:11–15`, `M/useAdminLogsQueries.ts:9–21`. Phiên STAFF ở §3.4.

**Playwright của dự án.** Thời lượng từng spec đọc từ dữ liệu kết quả Playwright. Cộng Browser guard theo spec, tách console 4xx chủ đích khỏi lỗi ngoài dự kiến. Xem `playwright.config.ts:5–31`, `e2e/helpers/browser.ts:4–49`. Có thay thế tài nguyên ngoài, không kiểm chứng CDN hoặc SePay thực.

| Spec dưới e2e/ | Kết quả | ms | Console 4xx chủ đích | Console khác | pageerror | HTTP 5xx |
|---|---|---:|---:|---:|---:|---:|
| 01-public-and-navigation.spec.ts | PASS | 28.982 | 2 | 0 | 0 | 0 |
| 02-guest-quickbooking-and-seat-rules.spec.ts | PASS | 23.354 | 1 | 0 | 0 | 0 |
| 03-checkout-f5-recovery-and-cancel.spec.ts | PASS | 12.592 | 2 | 0 | 0 | 0 |
| 04-sepay-webhook-and-member.spec.ts | PASS | 25.924 | 1 | 0 | 0 | 0 |
| 05-admin-rbac-checkin-and-alerts.spec.ts | PASS | 60.781 | 2 | 0 | 0 | 0 |
| 06-mobile-responsive.spec.ts | PASS | 15.586 | 0 | 0 | 0 | 0 |
| Tổng theo spec | 6/6 | 167.219 | 8 | 0 | 0 | 0 |

Thời gian từng spec không gồm toàn bộ khởi động server, setup và teardown. HTTP 500 ở phép thử cố tình gây lỗi §4.2 và §4.4 được đo trên fixture RAM khác, ngoài phiên Playwright.

<a id="s5"></a>
## 5. Lỗi còn sót và hồi quy cần xử lý

Xếp hạng dựa trên tác động khi điều kiện tái hiện xảy ra. Các khuyến nghị dưới đây chưa được áp dụng. P0 chặn nâng cấp có thể làm mất dữ liệu hoặc khiến API không chạy. P1 chặn phát hành do sai nghiệp vụ, tiền, lịch hay dữ liệu riêng tư. P2 cần sửa về tính nhất quán và kiểm định. P3 là sai khác hợp đồng hoặc rủi ro bảo trì. Các tình huống dùng dữ liệu giả lập hoặc đọc mã như đã ghi.

### P0

**P0-01 · DB đã chạy migration cũ không có đường nâng cấp tương thích.** Đối chiếu `0016_admin_catalog_lifecycle.sql:3–8`, `0017_admin_users_and_cms.sql:26–29,38–40`, `R/movieRepository.ts:72–73,91,107`, `H/health.ts:6–8`. Chạy đối chứng A cũ ở §4.1 rồi dùng app hiện tại cho 4 API 500 dù health 200. Việc mất 6.307 suất xảy ra khi chạy 0016 **cũ** trên A. Chưa có bằng chứng production từng ở tình trạng đó. Trước phát hành cần kiểm tra cấu trúc thực tế theo phiên bản, giữ bản sao có thể khôi phục, bổ sung đường nâng cấp mới có kiểm tra cột/index, chuyển status ended sang cờ đúng và đối soát số suất với bản sao. Không chạy lại mù quáng 0016 hoặc ghi đè lịch sử. Chỉ mở phát hành khi cả A/B và bản sao schema cũ nâng cấp được, giữ dữ liệu và các URL phim trả đúng. Dữ liệu đã bị xóa cần phục hồi từ nguồn có thẩm quyền.

### P1

| Mã và ảnh hưởng | Tái hiện, bằng chứng | Sửa và điều kiện kiểm lại |
|---|---|---|
| P1-01 · Vẫn bán vé sau khi ngừng phim hoặc rạp | Tắt riêng từng đối tượng rồi gọi luồng lịch → báo giá → giữ ghế → đặt. Hono 201 và có PENDING mới ở cả hai ca (§4.2). `R/adminCatalogShowtimeRepository.ts:14–26`, `R/adminShowtimeBatchRepository.ts:28–40,72–80`, `R/showtimeRepository.ts:40–45,73–95`, `R/bookingRepository.ts:16–29` | Áp dụng chung kiểm tra phim chưa kết thúc, rạp đang hoạt động, trạng thái và thời gian suất. Kiểm lại ngay trong lệnh ghi cuối. Chặn bán trên suất cũ, tạo/mở lịch trái trạng thái. Giữ nguyên quyền đọc vé lịch sử. |
| P1-02 · Giảm quota làm hỏng quyền dùng voucher đã giữ | used=3, max=9, có PENDING còn hạn. Đổi max=3 rồi thanh toán đúng 90.000 trước hạn nhận LATE_PAYMENT_NEEDS_REFUND. `R/adminCatalogVoucherRepository.ts:84–90`, `R/bookingCreationRepository.ts:33–38`, `functions/api/services/sepayPaymentService.ts:62–70,83–88` | Tính cả lượt đang giữ khi sửa quota trong cùng điều kiện ghi. Hoặc dành riêng quyền sử dụng cho đơn đã xác nhận. Kiểm lại với đặt, giảm quota và quyết toán cạnh tranh, giao dịch hợp lệ phải thành PAID một lần. |
| P1-03 · Lô không cho bỏ qua vẫn ghi một phần và trả 201 | Giữ hai lô tại điểm ghi như §4.2. Chỉ tạo 3/4, hai phản hồi 201, skippedConflicts rỗng. Với hai lô một suất có thể ghi log cho lô tạo 0. `R/adminShowtimeBatchRepository.ts:62–88` | Dùng ràng buộc hoặc kiểm tra trong cùng giao dịch để hủy cả lô nếu số thực tạo khác số yêu cầu khi skipConflicts=false. Trả 409 và không có log thành công cho lô thua. Khi cho phép bỏ qua, trả đúng danh sách và ghi số thực tạo. Chỉ kiểm sau khi commit sẽ không phục hồi tính nguyên tử. |
| P1-04 · PII có thể lưu nguyên trong log | Gửi reason giả lập dạng có dấu cách và +84 khi trừ/cộng Stars. Mẫu bổ sung trả 201 và còn dữ liệu. IPv6 rút gọn giữ nhầm phần host (§4.4). `R/auditLogRepository.ts:3–5,19–37` | Giảm dữ liệu tự do ghi vào audit, chuẩn hóa định dạng số trước khi che và phân tích địa chỉ IPv6 đủ 128 bit trước khi lấy /48. Nếu không phân tích được, bỏ trường. Đo lại bằng mẫu quốc tế, phân cách, IPv6 rút gọn và đọc trực tiếp log, ngoài I10. |

### P2

| Mã | Tái hiện, bằng chứng | Sửa và điều kiện kiểm lại |
|---|---|---|
| P2-01 · Audit khóa trùng đích và lỗi sai đối tượng | Hai ADMIN khóa cùng MEMBER, chỉ 1 đổi trạng thái nhưng 2 USER_DISABLED. Repo báo LAST_ADMIN_PROTECTED. Gọi lại khi đã khóa sinh log thứ 3. `R/adminUserActionRepository.ts:35–50` | Ràng buộc xóa session và audit vào đúng lần chuyển trạng thái bằng mã thay đổi hoặc trigger giao dịch. Phân biệt đích đã khóa với ADMIN cuối. Kiểm tra 1 log cho 1 thay đổi dù gọi lặp. |
| P2-02 · Hạn mức khi hủy hộ khác nhau theo đường gọi | Admin hủy PENDING của khách ở URL chung trả 200, 1 audit. Nhánh này không gọi limiter admin-cancel như URL Admin. `H/bookingWriteRoutes.ts:90–103`, `H/adminOrderRoutes.ts:101–107`. Đã đo hạn mức URL Admin, chưa đo quá ngưỡng trên URL chung | Đặt cùng kiểm soát theo actor cho nghiệp vụ hủy hộ và cùng quy tắc lý do. Kiểm thử cả hai đường dùng chung bộ đếm. |
| P2-03 · Ngày voucher không hợp lệ hoặc bị đổi ngoài ý muốn | PATCH 31/02/2027 trả 200. Đọc UI thấy ngày null được thay bằng hôm nay rồi gửi khi sửa quota. `H/adminCatalogRoutes.ts:16`, `R/adminCatalogVoucherRepository.ts:79–90`, `U/AdminVoucherPanel.tsx:56–63,92` | Kiểm ngày lịch thật và thứ tự ngày tại server. Form phân biệt giá trị rỗng với không sửa. Kiểm lại trên voucher không hạn, đổi riêng quota phải giữ ngày null. |
| P2-04 · E-Voucher tắt vẫn được hiển thị khả dụng | Hono trả expiresAt=null, hai cờ đều false cho voucher đã tắt. Nhánh JSX tương ứng chọn Khả dụng. `R/starsRedeemRepository.ts:46–60`, `src/features/admin/api/adminUsersCmsApi.ts:13`, `U/users/AdminUserDetailModal.tsx:131–139` | Trả trạng thái hiệu lực thống nhất với kiểm tra giá và khai báo ngày nullable. Kiểm nhãn tắt, hết hạn, đã dùng, không hạn. |
| P2-05 · Cache chưa đồng bộ | Kiểm tra tám nhóm ở §4.6. Ví dụ sửa phim chỉ làm mới movies, hoặc hoàn đơn bỏ qua chi tiết user. `M/useAdminCatalogQueries.ts:27–33,62–97`, `M/useAdminOrdersQueries.ts:31–51`, `M/useAdminUsersCmsQueries.ts:57–100` | Dùng chung tập queryKey theo tác động, cập nhật chi tiết và danh sách thực sự thay đổi. Kiểm với cache đã nạp trước khi sửa, cả khi quay lại màn hình chưa hết staleTime. |
| P2-06 · API danh sách phim không đồng nhất | Phim is_ended=1 hiển thị ended ở danh sách phân trang, showing ở nhánh không tham số. `H/adminMovieRoutes.ts:61–65`, `R/adminCatalogMovieRepository.ts:15–23` | Dùng cùng phép ánh xạ trạng thái ở hai nhánh, kiểm cả picker lập lịch. |
| P2-07 · Thông điệp lỗi không đúng | Bốn query limit=51 để lộ câu tiếng Anh. Mã giới hạn CSV bị đổi chỗ với message (§4.6). `H/adminOrderRoutes.ts:44`, `H/adminUserRoutes.ts:46`, `H/adminMovieRoutes.ts:68`, `H/adminShowtimeRoutes.ts:54`, `U/orders/AdminOrdersView.tsx:47–55` | Trả thông điệp Việt cố định theo mã, tạo ApiError theo thứ tự status, message, code. Đối chiếu toast của 2.001 dòng với catalog, kiểm response sai kiểu và vượt trần. |
| P2-08 · Chi phí đọc có thể tăng theo dữ liệu | Lặp Q04/Q09, Q46/Q48, Q01/Q03 và Q33–Q36, xem §4.3. GET voucher không tham số chưa phân trang. `R/adminOrderQueryRepository.ts:87–99,115–116`, `R/adminRevenueRepository.ts:28–39,56–82`, `R/adminUserQueryRepository.ts:24–44,90–100`, `H/adminCatalogRoutes.ts:56–60` | Thử các index bên dưới, đo lại EQP và số hàng đọc. Chuyển lọc scope/phân trang voucher lên server. Chưa đo độ trễ production. |
| P2-09 · Lệnh kiểm thử mặc định không qua ổn định | 3/3 lần npm run test exit 1. Hai test tiếp tục chạm 5.000 ms ở 2 lượt sau. `package.json:15`, `T/adminCatalogPhase3.test.ts:5`, `T/postAuditStabilization.test.ts:10` | Tách ca dài, đo thời gian dựng fixture, đánh giá riêng worker và timeout trên cùng snapshot. Chạy lại lệnh mặc định nhiều lần trước phát hành. 86/86 ở cấu hình chẩn đoán chưa thay thế bước này. |

Đối với P2-08, ưu tiên đo trên bản sao dữ liệu tương đương tải thực. Thử index audit_logs(action, target_type, created_at DESC, id DESC), webhook_logs(outcome, received_at DESC, id DESC), bookings(created_at DESC, id DESC) và bookings(user_id, created_at DESC, id DESC). Với Q60 cần chú ý khóa phụ rowid DESC. Thử tìm email chuẩn hóa theo đúng giá trị hoặc tiền tố nếu phù hợp yêu cầu tìm kiếm. Cân nhắc tổng hợp doanh thu theo ngày VN và loại bỏ JOIN dư ở truy vấn đếm. Không tự động thêm index cho bảng nhỏ như banners chỉ vì SCAN. Đây là đề xuất cần benchmark, chưa thay đổi schema.

### P3

| Mã | Tái hiện, bằng chứng | Sửa và kiểm lại |
|---|---|---|
| P3-01 · Chuẩn hóa eventId trước kiểm tra | ID có khoảng trắng bao quanh trả 200, khác điều kiện từ chối mọi khoảng trắng. `functions/api/services/sepayPayload.ts:5–7` | Kiểm tra chuỗi gốc trước trim nếu hợp đồng yêu cầu từ chối tuyệt đối. Chạy lại cả 4 mẫu ở §4.4. |
| P3-02 · Mã từ chối soát tay | STAFF nhận đúng HTTP 403 nhưng mã MANUAL_CHECKIN_ADMIN_ONLY thay vì FORBIDDEN. `H/adminCheckinRoutes.ts:19–22` | Chốt mã máy công khai và đồng bộ hợp đồng kiểm thử. Giữ phân quyền soát tay và QR riêng. Không quan sát thấy cấp nhầm quyền. |
| P3-03 · Mốc ngày cứng còn lại | Đọc fixture voucher có validFrom=2026-01-01, validTo=2030-12-31 ở `T/adminAuditAndWebhooks.test.ts:21`. Ngày của suất chiếu đã động | Dùng ngày tương đối theo đồng hồ kiểm thử. **NOT VERIFIED** lỗi thực thi tại năm 2031. |

<a id="s6"></a>
## 6. Xác nhận chỉ đọc và dọn sạch

**Không đạt điều kiện SHA-256 toàn cây bất biến.** Git HEAD giữ nguyên `01df5ea75e9cf1da129c85678c23207dfc5a8128`. Trước kiểm thử có 428 tệp tracked, worktree sạch và chưa có báo cáo đích. Trong phiên, scripts/promote-admin.mjs thay đổi cùng ba tệp mới ngoài báo cáo. Không xác định tác giả từ git status. Kiểm toán chỉ biên tập tài liệu `docs/qa-audit/ADMIN_FULL_STRICT_REVIEW.md`, không sửa hay khôi phục mã sản phẩm. Build, Playwright và Wrangler đã tạo đầu ra kiểm thử/thực thi theo lệnh được yêu cầu. Git không bao gồm các thư mục bị ignore trong phép băm.

**Cách tính.** Đọc danh sách từ `git ls-files -z`, bỏ phần tử rỗng cuối, sắp tăng dần tên bằng Array.sort của Node. Cách A cập nhật SHA-256 tuần tự cho từng đường dẫn UTF-8, một byte NUL và toàn bộ byte tệp trên đĩa, không chuẩn hóa xuống dòng. Cách B cập nhật bằng toàn bộ danh sách có NUL gốc trước rồi nối byte tệp theo cùng thứ tự đã sắp. Bản ghi đầu lúc 2027-01-01T00:52:27.303Z, đối chiếu sau kiểm thử trước khi ghi báo cáo lúc 2027-01-01T01:17:10.107Z. Lặp phép băm và đọc trạng thái sau khi lưu.

| Phạm vi | Đầu phiên | Sau kiểm thử và khi chốt |
|---|---|---|
| Tệp Git theo dõi | 428 | 428 |
| SHA-256 A | `d40f24de05f0ccbcd63a20c4b99309cd01ebb6f3bf972ba851fb208874d0e69d` | `4e5e7fc0f4b9a65969c1decd1c7498f12066375062b4dfe96ab96fe557cb133c` |
| SHA-256 B | `f8dd51825e7a73fd88f3cf46fbe64c98f3652ff12b7be3212539f0e391e434cb` | `b44d5789f0a798905b58146be54840e2d55b7e86b9a244c03df5e1f579f87ce6` |

**Đối chiếu bổ sung, không thay thế kết quả trên.** `git diff --name-only 01df5ea` chỉ báo scripts/promote-admin.mjs trong nhóm tracked. Lấy đúng danh sách 428 đường dẫn từ commit đầu, đọc byte hiện hành của 427 tệp và chỉ thay phần nội dung scripts/promote-admin.mjs bằng blob LF của commit đầu **trong RAM**. SHA-256 A thu được `d40f24de05f0ccbcd63a20c4b99309cd01ebb6f3bf972ba851fb208874d0e69d`, trùng mốc ban đầu. SHA-256 A của riêng 427 tệp còn lại khi chốt là `79baf92409d9d1f26848890b1f6c82c57a6be0150f9e11fa2c251dddbb67722c`. Không checkout, reset, stash, add, commit, push, deploy hay gọi D1 remote. Không ghi thông tin xác thực vào tài liệu.

**git status --short** lúc đầu trả exit 0, không có dòng nào. Sau kiểm thử, trước lúc tạo tài liệu có bốn dòng sau.

```text
 M scripts/promote-admin.mjs
?? functions/api/lib/__tests__/adminScriptsCrypto.test.ts
?? scripts/create-admin.d.mts
?? scripts/create-admin.mjs
```

Khi chốt, lệnh trả exit 0, có thêm đúng đường dẫn báo cáo chưa theo dõi.

```text
 M scripts/promote-admin.mjs
?? docs/qa-audit/ADMIN_FULL_STRICT_REVIEW.md
?? functions/api/lib/__tests__/adminScriptsCrypto.test.ts
?? scripts/create-admin.d.mts
?? scripts/create-admin.mjs
```

**Dọn dữ liệu kiểm thử.** Đã đóng DB SQLite trong RAM. Các DB này tự giải phóng khi đóng, không có tệp DB tạm cần giữ. Đã đóng Chromium và dừng Worker phụ cùng tiến trình con. Kiểm tra lại không thấy workerd hay chrome-headless-shell, 0 listener trên 127.0.0.1:18792. Giữ hai kho D1 local của dự án. Đầu ra lần dọn riêng cuối cùng bằng `node e2e/helpers/cleanupD1.mjs` và mã thoát do trình chạy ghi lại.

```text
D1 local .wrangler/e2e {"test_payment_transactions":0,"test_webhook_logs":0,"test_audit_logs":0,"test_booking_combos":0,"test_booking_seats":0,"test_bookings":0,"test_seat_holds":0,"test_stars_ledger":0,"test_sessions":0,"test_vouchers":0,"test_combos":0,"test_promotions":0,"test_articles":0,"test_banners":0,"rate_limits":0,"test_users":0,"test_showtimes":0,"test_rooms":0,"test_movies":0}
EXIT 0 ms=4812
```

**19/19 bộ đếm bằng 0**. Đọc lại tại hai đường dẫn dưới đây cho kết quả giống nhau. Số 0 áp dụng cho dữ liệu kiểm thử được helper đếm. Dữ liệu danh mục và lịch seed vẫn tồn tại.

| Persistence | Migration | Suất | User / đơn / audit / rate / webhook | Có is_ended | Index yêu cầu | Lỗi FK | Vi phạm I1–I10 |
|---|---:|---:|---|---:|---:|---:|---:|
| .wrangler/e2e/v3/d1/miniflare-D1DatabaseObject | 17 | 6.307 | 0 / 0 / 0 / 0 / 0 | 1 | 6/6 | 0 | 0 |
| .wrangler/state/v3/d1/miniflare-D1DatabaseObject | 17 | 6.307 | 0 / 0 / 0 / 0 / 0 | 1 | 6/6 | 0 | 0 |

**Điều kiện để xem xét lại NO-GO.** Xác minh đường nâng cấp với bản sao schema cũ, vá và đo lại các tình huống P1, chỉnh những hợp đồng còn sai, chạy lại bộ lệnh mặc định trên một snapshot không đổi. Mọi kết luận ở đây giới hạn trong môi trường local. Trạng thái production và giới hạn thực tế của Cloudflare vẫn **NOT VERIFIED**.
