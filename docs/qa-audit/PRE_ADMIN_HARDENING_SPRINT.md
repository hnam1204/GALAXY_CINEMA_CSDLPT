# CINEMAVERSE · Kết quả gia cố trước khi xây dựng Admin

**31/12/2026 · localhost · mã nguồn làm việc trên `main@a44282d` · Windows, Node 24.10.0, npm 11.19.0**

Đối chiếu [kiểm toán Production](PRE_ADMIN_PRODUCTION_AUDIT.md) và [kiểm toán pháp chứng](PRE_ADMIN_FORENSIC_AUDIT.md). Hai báo cáo gốc được giữ nguyên. Phạm vi bao gồm API, ứng dụng, migration 0014, kiểm thử và dữ liệu cục bộ. Không deploy, không truy cập D1 remote và không chuyển tiền.

**Kết luận** · Các thay đổi A1–A7 và B1–B9 theo yêu cầu đã qua kiểm thử cục bộ. Có thể tiếp tục phát triển Admin trên localhost. Chưa đủ cơ sở mở bán bằng lịch mẫu hoặc xác nhận hoạt động của SePay và ngân hàng thật. Nếu tính cả thông báo tài nguyên HTTP 4xx có chủ đích thì console thô của cả suite chưa bằng 0.

## 1. Kết quả đo

| Lệnh hoặc phép đo | Exit | Kết quả |
|---|---:|---|
| SQLite `:memory:` với 0001–0014, lần hai chèn đơn PAID và giao dịch trước 0014 | 0 | 14/14 ở cả hai DB, `integrity_check=ok`, không vi phạm khóa ngoại, 30 index tên `idx_*`. Giữ nguyên số tiền và trạng thái cũ. Đóng và giải phóng DB sau mỗi lần. |
| `npm run db:migrate:local` | 0 | 0014 thành công, 15 câu lệnh. D1 mặc định có 14 migration, 30 index tên `idx_*`, 0 lỗi khóa ngoại. |
| `npm run typecheck` và `tsc --noEmit --strict` riêng cho Playwright | 0 | Không có lỗi TypeScript. Cấu hình functions kế thừa strict và gồm cả src. |
| `npm run test` | 0 | 79/79 qua, 18 tệp, Vitest 5,03 giây. Node cảnh báo `node:sqlite` còn thử nghiệm. |
| `npm run build` × 2 liên tiếp | 0 / 0 | 7,605 và 7,522 giây theo đồng hồ ngoài. 44 tệp dist, 31 assets, 30 JS, 0 map, 0 `console.*` trong entry và toàn bộ JS, 0 `debugger`. Không còn cảnh báo vòng phụ thuộc auth và đặt vé. |
| `npm run test:e2e` × 2 liên tiếp | 0 / 0 | **6/6 rồi 6/6**, Chromium, 1 worker, 0 retry, 87,609 và 84,825 giây. |
| `node e2e/helpers/cleanupD1.mjs` | 0 | Cả 12 bộ đếm đều bằng 0. Đối chiếu độc lập DB mặc định bên dưới. |
| TypeScript Compiler API, `rg`, `git diff --check` | 0 | 180 TS và 88 TSX kể cả test. Tối đa 120/150 dòng. 532 quan hệ import giữa các tầng. 0 vi phạm chiều import, truy cập nội bộ chéo feature, annotation any, chỉ thị bỏ qua TypeScript, transition-all hoặc 100vh. |

SHA-256 của tên tương đối và nội dung các tệp trong `dist/assets` theo thứ tự tăng dần trùng nhau ở hai build, `da2318e23ce1f73e4886f8151cfedeaf08d5e23a171f527eb90d5ef0662d5b51`. Entry là `index-B60GrEww.js`. Tổng assets 794.155 byte, gzip từng tệp cộng lại 249.313 byte.

## 2. Đối chiếu các lỗi nhóm A

Đường dẫn API bên dưới tính từ [functions/api](../../functions/api). Các ca Vitest gọi Hono và chạy SQL thật qua [bộ chuyển đổi SQLite](../../functions/api/__tests__/sqliteD1.ts), có rollback theo batch và chặn trên 100 tham số. Worker/D1 của Wrangler được chạy riêng cho E2E và kiểm chứng bổ sung.

| Mục | Thay đổi và bằng chứng |
|---|---|
| A1 | [sepayPaymentService.ts](../../functions/api/services/sepayPaymentService.ts) ghi PAID, QR, paid_at và ID nội bộ của giao dịch thắng. Trong cùng batch, mọi thao tác voucher và Stars kiểm tra đơn thắng và giao dịch còn RECEIVED. [payments.test.ts](../../functions/api/__tests__/payments.test.ts) kiểm tra đơn hết hạn sau khi đọc, hủy, thiếu điểm, quota, đổi chủ voucher và các lần gửi cạnh tranh. Nhánh thua ghi LATE_PAYMENT_NEEDS_REFUND, tăng 0 lượt, thêm 0 bút toán. |
| A2 | [paymentRepository.ts](../../functions/api/repositories/paymentRepository.ts) tiếp tục xử lý cùng giao dịch chưa xong, tăng số lần nhận, lưu thời gian, chặn dữ liệu mâu thuẫn. Cảnh báo tính từ lần nhận đầu dù có lần thử mới. Test ép lỗi giữa batch rồi gửi lại cho kết quả 2 lần nhận, 1 lần quyết toán. |
| A3 | [bookingRouteShared.ts](../../functions/api/routes/bookingRouteShared.ts) tách quyền đọc và hủy. [booking.test.ts](../../functions/api/__tests__/booking.test.ts) đo STAFF hủy, đọc và poll đơn người khác đều 403, không có QR. ADMIN và chủ đơn vẫn đọc vé hợp lệ. STAFF không thấy doanh thu, số tiền hoặc nội dung chuyển khoản tại hai API quản trị. |
| A4 | [adminPaymentRepository.ts](../../functions/api/repositories/adminPaymentRepository.ts) và [giao diện xử lý](../../src/features/admin/model/useAlertResolution.ts) phân biệt đóng cảnh báo với ghi nhận hoàn toàn vé. Hai lần xử lý đồng thời trả 200 và 409 PAYMENT_ALERT_ALREADY_RESOLVED. Vé đã soát bị chặn. Hoàn toàn vé gỡ QR, lưu ghế, nhả chỗ và đảo EARN theo kỳ gốc. E2E 05 xác nhận cả hai chế độ và đặt lại ghế đã nhả. |
| A5 | [adminCatalogShowtimeRepository.ts](../../functions/api/repositories/adminCatalogShowtimeRepository.ts) kiểm tra giao nhau khi INSERT, kể cả qua nửa đêm. [Form chọn phòng](../../src/features/admin/ui/AdminShowtimeForm.tsx) tải theo rạp. Suất 10:05 dài 121 phút cộng 15 phút dọn chặn 10:06 và 12:20 bằng 409, nhận 12:21. Giờ 24:60, thiếu phòng và phòng khác rạp trả 400. |
| A6 | [bookingCreationRepository.ts](../../functions/api/repositories/bookingCreationRepository.ts) kiểm tra đơn chờ còn hạn, điểm, quota và chủ voucher ngay khi ghi. [bookingLifecycleRepository.ts](../../functions/api/repositories/bookingLifecycleRepository.ts) kiểm tra số dòng khi hủy. Hủy thua trả 409 và giữ ghế PAID. Lịch sử và chi tiết đọc được mã ghế sau khi nhả. |
| A7 | [starsRedeemRepository.ts](../../functions/api/repositories/starsRedeemRepository.ts) ghi debit và voucher có điều kiện trong 1 batch. [membership.test.ts](../../functions/api/__tests__/membership.test.ts) đổi 20 Stars từ 100 còn 80, cấp một voucher 20.000 đồng đúng chủ. Ép lỗi INSERT giữ nguyên 100. Người khác báo giá và tạo đơn với mã riêng đều bị 403. |

Kiểm tra bổ sung bằng `wrangler.createTestHarness` với cấu trúc bảng và index lấy từ SQLite sau 0014, dữ liệu giả và khóa tạm. Đơn quá hạn có 0 dòng Stars và 0 lượt voucher. Một giao dịch RECEIVED được xử lý lại thành công. Sau khi gửi lặp và gửi giao dịch khác, còn 1 PAID, 1 MATCHED, 2 khoản trễ hoặc trùng tính cả đơn quá hạn, 1 lượt voucher, 2 dòng Stars của đơn và 0 RECEIVED. Đã đóng harness.

## 3. Nền tảng và trải nghiệm

| Mục | Thay đổi và bằng chứng |
|---|---|
| B1 | [memberRepository.ts](../../functions/api/repositories/memberRepository.ts) phân trang 30, giới hạn 50, trả meta và sắp xếp có khóa phụ. D1 local thật với 105 đơn và limit=150 trả HTTP 200, 50/50/5, 105 ID khác nhau. Trình duyệt tải lũy kế 30/60/90/105. [Worker](../../functions/worker.ts) chạy cron mỗi 15 phút, tối đa 5 lô × 200 bản ghi mỗi loại. GET không quét TTL toàn cục. |
| B2 | [loyaltyPolicy.ts](../../functions/api/lib/loyaltyPolicy.ts) và [voucherPricing.ts](../../functions/api/lib/voucherPricing.ts) dùng mốc loại trừ 17:00 UTC. Ngày 31/12/2026 lúc 16:59:59Z còn 100 điểm, 17:00:00Z còn 0. Voucher ngày trần còn giảm lúc 23:30 VN và hết lúc 00:00 hôm sau. |
| B3 | [userRepository.ts](../../functions/api/repositories/userRepository.ts) đổi mật khẩu và thu hồi phiên khác cùng batch. Ghi qua cookie cần Origin hoặc Referer phù hợp. [useAuthQueries.ts](../../src/features/auth/model/useAuthQueries.ts) xóa QueryClient và hủy yêu cầu đang chạy. [bindBookingSession.ts](../../src/app/bindBookingSession.ts) đồng bộ reset giỏ, QR và hold khi đổi tài khoản, vai trò hoặc logout. [Test](../../src/app/__tests__/sessionCache.test.ts) giữ lựa chọn lần đầu đăng nhập của khách. |
| B4 | Thiếu thông tin ngân hàng trả 503 trước tạo đơn. [sepayPayload.ts](../../functions/api/services/sepayPayload.ts) đọc tối đa 32.768 byte, kiểm tra số tiền nguyên dương và đối chiếu tài khoản nếu payload có trường này. [Test](../../functions/api/__tests__/paymentsPayload.test.ts) nhận đúng trần, từ chối quá trần, UTF-8 nhiều byte, sai tài khoản và số tiền sai. |
| B5 | [requestAudit.ts](../../functions/api/middleware/requestAudit.ts) gắn X-Request-Id và ghi JSON cho lỗi và webhook. Chỉ ghi requestId, method, mẫu path, status, errorCode, durationMs. [Test](../../functions/api/__tests__/observability.test.ts) đối chiếu ID và xác nhận mẫu đường dẫn không chứa mã vé, tham số query, email, cookie. |
| B6 | [requestLifecycle.ts](../../src/shared/api/requestLifecycle.ts) giới hạn 15 giây. Đọc trạng thái và khôi phục đơn thử lại tối đa hai lần khi mất mạng hoặc gặp 5xx, không tự phát lại lệnh ghi. [Step4Checkout.tsx](../../src/features/booking-flow/ui/Step4Checkout.tsx) kiểm tra lại trạng thái khi hết hạn, ẩn QR khi cần đối soát. E2E 03–04 xác nhận F5 và tự chuyển sang vé đã thanh toán. |
| B7 | [crypto.ts](../../functions/api/lib/crypto.ts) dùng timingSafeEqual gốc của Workers cho API key, mật khẩu và chữ ký vé. Node dùng hàm gốc của node:crypto trong Vitest. Tài khoản không tồn tại vẫn thực hiện một lần PBKDF2. Giới hạn theo tài khoản gồm 5 lần đổi mật khẩu và 10 lần đổi Stars mỗi 15 phút, 60 lần giữ ghế mỗi phút, 15 lần tạo đơn mỗi 15 phút. |
| B8 | Kiểm tra HTTP trên 127.0.0.1 cho /, /admin, /admin/dashboard, /api/health và /robots.txt đều 200, có HSTS, CSP chặn frame-ancestors và object-src, geolocation=(self). Admin và API có noindex, nofollow. Health có request ID. Robots trả text/plain đúng tệp với 7 crawler và quy tắc chung. SPA dùng cấu hình Workers Assets hiện hữu. |
| B9 | [catalog.test.ts](../../functions/api/__tests__/catalog.test.ts) quét 62/62 mã đã kiểm toán và 2 mã mới của đối soát. [Từ điển](../../src/shared/feedback/errorCatalog.ts) có thêm lỗi mạng. Form đăng nhập, đăng ký, quên mật khẩu và soát vé hiển thị tiếng Việt. Không đưa lỗi Zod/SQLite thô lên UI. |

Đã gọi sự kiện `scheduled` qua Wrangler TestHarness. Kết quả `outcome=ok`, hết bản ghi giới hạn và hold cũ, giữ một phiên còn hạn, đơn thành EXPIRED, snapshot chứa A2 và không còn ghế đang chiếm. Đường dẫn thử `/__scheduled` trả HTML của SPA trong cấu hình assets, nên phép đo sử dụng trực tiếp sự kiện Worker. Vitest thử thêm 205 bản ghi để kiểm tra qua ranh giới lô.

Storefront có [6 hình WebP minh họa](../../public/halls) 960×540, cả 6 giải mã được trong Chromium. Step 5 và soát vé dùng sắp xếp ghế tự nhiên. Đã sửa tên thương hiệu trong nguồn banner, trình sinh seed và dữ liệu banner cũ khớp chính xác.

## 4. Playwright và dữ liệu cục bộ

Bốn trace mạng của lần kiểm toán trước đều ghi nhận `POST /api/auth/register` trả **429** ở 02–05. Các lần chạy dùng chung khóa `register:local-client`, tối đa 5 lần trong 15 phút. Lượt trước để lại bộ đếm. Đăng ký bị từ chối trước khi UI có thể hiển thị 20 ★ hoặc nút Bắt đầu khám phá. Giữ nguyên hạn mức và yêu cầu đăng ký trả 201 ngay trong [helper](../../e2e/helpers/testUtils.ts).

[Playwright](../../playwright.config.ts) build ứng dụng rồi dùng Worker tại 127.0.0.1:18788 và D1 riêng `.wrangler/e2e`. Setup chạy migration, dọn dữ liệu và tạo lịch động. Teardown chạy [cleanupD1.mjs](../../e2e/helpers/cleanupD1.mjs). Chỉ xóa suất chiếu gắn với ba ID phòng thử nghiệm, không suy đoán dựa trên độ dài ID. Các tài nguyên ngoài máy như QR ngân hàng, bản đồ, phông chữ và CDN dùng dữ liệu thay thế cục bộ. Webhook gửi vào API local.

| Ca | Lần 1 | Lần 2 | HTTP lỗi chủ đích trên giao diện mỗi lượt |
|---|---:|---:|---|
| 01 · Điều hướng, phòng cao cấp, 404 | 14,6 s | 14,6 s | Phim thiếu 404, đơn khi chưa đăng nhập 401 |
| 02 · Mua nhanh, ghế đôi, đăng ký giữ lựa chọn | 9,8 s | 8,6 s | Sai thông tin đăng nhập 401 |
| 03 · Combo, F5 và hủy đơn | 7,7 s | 6,9 s | Voucher sai 400, đơn không tồn tại 404 |
| 04 · Webhook, vé, thành viên, Stars | 14,7 s | 14,7 s | Mật khẩu hiện tại sai 400 |
| 05 · Phân quyền, soát vé, đối soát | 9,7 s | 9,2 s | QR không hợp lệ 400, soát trùng 409 |
| 06 · Tablet và mobile | 6,3 s | 7,4 s | Không có |

Mỗi lượt có **8 thông báo console thô** từ Chromium khi nhận 4xx, 0 lỗi console ngoài dự kiến, 0 pageerror và 0 HTTP 5xx trong trang. [Bộ kiểm tra trình duyệt](../../e2e/helpers/browser.ts) xác nhận đúng phương thức, URL và status ở từng thao tác, chỉ phân loại thông báo tài nguyên tương ứng một lần. Lỗi phát sinh thêm làm hỏng test. Phép đo riêng đăng ký hợp lệ, đọc 105 đơn và mở trang phòng chiếu có **0 lỗi console thô**, 0 pageerror, 0 HTTP 4xx/5xx.

Sau lượt cuối và kiểm tra bổ sung, cả D1 riêng lẫn D1 mặc định có 0 dữ liệu thử trong 12 nhóm gồm giao dịch, combo đã đặt, ghế đã đặt, đơn, hold, Stars, phiên, voucher thử, bộ đếm giới hạn, người dùng, suất và phòng thử. D1 mặc định vẫn giữ 6.307 suất OPEN.

## 5. Giới hạn trước khi mở bán

- **Lịch mẫu cũ** có 5.406 trên 6.271 cặp suất OPEN liên tiếp cùng phòng chồng thời lượng phim. Tính cả 15 phút dọn phòng có 5.496 cặp. API chặn tạo mới. Không tự động sửa, đổi giờ hoặc xóa lịch đã có.
- [0014](../../migrations/0014_pre_admin_hardening.sql) giữ NULL cho lịch sử thiếu mốc thanh toán và ID giao dịch. Chi tiêu cũ tạm tính theo created_at. Snapshot mới lưu mảng mã ghế, không khôi phục ghế đã xóa trước migration. Đã chuyển mốc Stars cũ đúng mẫu thêm một giây.
- Hoàn toàn vé chỉ áp dụng cho giao dịch dư đã khớp với vé PAID chưa soát, có kiểm tra giao dịch thắng hoặc lịch sử cũ chỉ có một giao dịch khớp. Hệ thống ghi nhận sau khi vận hành đã hoàn tiền bên ngoài. Giữ lượt voucher và Stars đã dùng, chỉ thu hồi Stars đã cộng.
- GET /api/auth/session cho phép UI kiểm tra trạng thái khách. GET /api/auth/me vẫn yêu cầu phiên. Do chưa có dịch vụ gửi thư, khôi phục mật khẩu trả 503 SERVER_MISCONFIGURED để tránh báo đã gửi thư sai thực tế.
- Chưa kiểm chứng Cloudflare từ xa, cron chạy tự động theo đồng hồ trên hạ tầng thật, giao dịch ngân hàng, tài nguyên bên thứ ba hay tải đồng thời trên nhiều vùng. Hình phòng chiếu là ảnh minh họa.
