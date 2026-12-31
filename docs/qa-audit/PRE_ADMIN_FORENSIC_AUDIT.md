# CINEMAVERSE · Forensic Deep-Drill Audit trước Admin Production

## Bản ghi canonical cuối cùng

**Verdict: CẦN 1 SPRINT GIA CỐ NỀN TẢNG TRƯỚC.** Đây là phần chuẩn cuối của báo cáo. Phần phụ lục phía sau giữ lại báo cáo trước để truy nguyên, nhưng mọi số liệu mâu thuẫn trong phụ lục đã bị supersede bởi phần này.

Mốc đo là commit a44282d88b3a10a85cf7731ea1b3a24bcb4efe0c, Windows, Node 24.10.0, npm 11.19.0, 31/12/2026 UTC+7. Chỉ đọc source, D1 local, build và E2E. Không đọc D1 remote, không deploy, không in secret.

### Bảng chấm điểm

| Trụ cột | Điểm | Kết luận |
|---|---:|---|
| Kiến trúc và dependency | 78 | 0 TSX vượt 150 dòng. 5 TS vượt 120 dòng đều ở e2e. Build lặp ổn định. Thiếu public/_redirects, sourcemap false và drop console/debugger. |
| D1, migration, query plan | 76 | 13 migration sạch. Q1–Q5 và Q8 dùng index. Q6 sort bằng temp B-tree, Q7 chỉ dùng index status. |
| Giao dịch, Stars và timezone | 48 | Hai mốc giao năm vào đúng năm. Webhook có idempotency theo sepay_tx_id nhưng batch có thể ghi voucher/Stars sau khi booking update thất bại. |
| API, RBAC và bảo mật | 58 | 42 route. STAFF có thể đọc, lấy QR và hủy booking ngoài owner. Webhook không gọi timingSafeEqual. |
| Error contract và storefront | 68 | 15 mã map riêng, 47 mã thiếu nhánh tên. Premium hall thiếu ảnh phòng và còn brand fallback/seed. |
| Ops và observability | 55 | Health có SELECT 1. Không có requestId, structured logging hoặc Cron Trigger. |
| Admin foundation | 46 | Admin chunk 19.700 B raw. Thiếu audit_logs, webhook_logs, user lifecycle, seat snapshot và pagination. |
| Local verification | 62 | Typecheck, Vitest, build x2, migration và cleanup đạt. E2E cuối 2/6 pass, 4/6 fail. |

**Không được GO BUILD ADMIN** trước khi xử lý P0 RBAC, P0 payment atomicity và P1 E2E registration.

### Bằng chứng thực đo

#### Static scan và build

Lệnh tracked file đếm 242 file, 154 .ts và 88 .tsx. TSX vượt 150 là 0. TS vượt 120 là 5

- e2e/02-guest-quickbooking-and-seat-rules.spec.ts 208
- e2e/01-public-and-navigation.spec.ts 206
- e2e/05-admin-rbac-checkin-and-alerts.spec.ts 181
- e2e/04-sepay-webhook-and-member.spec.ts 169
- e2e/03-checkout-f5-recovery-and-cancel.spec.ts 139

Top TSX 10 file cao nhất là src/shared/ui/Modal.tsx 150, src/features/auth/ui/MemberTicketsTab.tsx 149, src/features/booking-flow/ui/Step2SeatMap.tsx 147, src/features/auth/ui/TicketDetailModal.tsx 147, src/features/booking-flow/ui/TicketSummarySidebar.tsx 147, src/features/auth/ui/StarsRedeemPanel.tsx 146, src/features/showtime/ui/ShowtimeSelector.tsx 144, src/pages/CinemasPage.tsx 143, src/pages/MovieDetailPage.tsx 143, src/shared/feedback/FeedbackDialogHost.tsx 142.

Top TS còn lại là functions/api/routes/auth.ts 120, src/features/booking-flow/model/useBookingFlowSync.ts 119, src/features/quick-booking/model/useQuickBooking.ts 117, e2e/06-mobile-responsive.spec.ts 117, src/features/booking-flow/model/useBookingFlowActions.ts 116.

Token scan src/functions trả any raw 1, @ts-ignore 0, @ts-expect-error 0, transition-all 0, 100vh 0, window.alert 0, window.confirm 0, window.prompt 0, console.log 0. any duy nhất là chuỗi test tại src/shared/feedback/__tests__/errorMapper.test.ts:7, không phải annotation. Type annotation any là 0.

package.json và package-lock cho installed versions hono 4.13.28, react 19.3.1, zod 4.6.7, vite 6.4.6, wrangler 4.177.0. npm audit --omit=dev exit 0, found 0 vulnerabilities. Hono 4.13.28 cao hơn ngưỡng 4.11.10 và 4.13.11 được yêu cầu rà soát. vite.config.ts:13-23 có emptyOutDir và ba manual chunks, không có sourcemap false hoặc drop console/debugger. functions/worker.ts:8-15 dùng ASSETS thay serveStatic.

Hai npm run build exit 0. Mỗi lần 1.795 modules transformed, 37 dist files, 31 assets, 784.702 B raw, 245.879 B gzip, 0 .map. Năm JavaScript chunk lớn nhất

| Chunk | Raw | Gzip |
|---|---:|---:|
| index-Cl64iWa8.js | 331.649 B | 104.334 B |
| vendor-react-COjmwST3.js | 97.894 B | 32.970 B |
| vendor-query-oL-ULmlz.js | 51.214 B | 15.724 B |
| BookingPage-Hjo2Otl4.js | 47.106 B | 14.478 B |
| MovieDetailPage-Cp96B0RX.js | 43.945 B | 17.157 B |

AdminPage-DK3TRpFo.js là 19.700 B raw, 6.011 B gzip. Hai lần có cùng SHA-256 ea55c749f3d8c371ccb9abcc36b56479571b14ddfe70635f84e55ea2907980ff.

public/_headers:1-7 có nosniff, DENY, HSTS, CSP và geolocation=(self). public/_redirects và public/robots.txt không tồn tại. Permissions-Policy camera=() xung đột camera scanner Admin. CSP còn unsafe-inline và img-src https:.

#### Migration sạch

Python sqlite3 chạy migrations/0001 đến 0013 trên tmp_audit.sqlite. Kết quả 13/13 apply, không lỗi cú pháp, cột hoặc index. Tables là articles, auth_rate_limits, banners, booking_combos, booking_seats, bookings, cinemas, combos, movies, payment_transactions, promotions, rooms, seat_holds, sessions, showtimes, stars_ledger, users, vouchers. Indexes là idx_articles_category, idx_auth_rate_limits_reset, idx_auth_rate_limits_reset_at, idx_booking_combos_booking_id, idx_booking_seats_booking_id, idx_booking_seats_showtime, idx_bookings_checkin, idx_bookings_created_at, idx_bookings_status_exp, idx_bookings_user, idx_bookings_user_status_exp, idx_cinemas_region, idx_movies_status, idx_payment_transactions_status, idx_promotions_active, idx_rooms_cinema, idx_seat_holds_showtime_exp, idx_seat_holds_token, idx_sessions_expires_at, idx_showtimes_lookup, idx_showtimes_room_slot, idx_showtimes_status_date_time, idx_stars_ledger_user_exp, idx_users_phone_unique, idx_vouchers_owner. tmp_audit.sqlite và journal đã xóa.

#### Query plan nguyên văn

| Query | SQLite/D1 detail |
|---|---|
| Q1 showtimes movie_id + show_date | SEARCH showtimes USING INDEX idx_showtimes_lookup (movie_id=?) |
| Q2 seat_holds showtime_id + expires_at | SEARCH seat_holds USING INDEX idx_seat_holds_showtime_exp (showtime_id=? AND expires_at>?) |
| Q3 PENDING theo user | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=? AND expires_at>?) |
| Q4 history theo user | SEARCH bookings USING INDEX idx_bookings_user (user_id=?) |
| Q5 spend theo năm | SEARCH bookings USING INDEX idx_bookings_user (user_id=? AND created_at>? AND created_at<?) |
| Q6 Admin status + created_at | SEARCH bookings USING INDEX idx_bookings_status_exp (status=?) ; USE TEMP B-TREE FOR ORDER BY |
| Q7 doanh thu theo created_at | SEARCH bookings USING INDEX idx_bookings_status_exp (status=?) |
| Q8 payment alert | SEARCH payment_transactions USING INDEX idx_payment_transactions_status (status=?) |

Không có SCAN TABLE trong tám query này. Đề xuất benchmark rồi thêm CREATE INDEX idx_bookings_status_created_at ON bookings(status, created_at DESC, id DESC và CREATE INDEX idx_payment_transactions_status_created_at ON payment_transactions(status, created_at DESC, id DESC).

#### Timezone và bloat

functions/api/lib/loyaltyPolicy.ts:40-45 cộng VN_OFFSET_MS. functions/api/repositories/userStarsRepository.ts:29-38 lọc PAID trong UTC range của năm VN.

- 2026-12-31 16:30:00 UTC là 23:30 VN 31/12 và vào chi tiêu 2026.
- 2026-12-31 17:30:00 UTC là 00:30 VN 01/01 và vào chi tiêu 2027.

expiresAt ledger lần lượt là 2026-12-31 16:59:59 UTC và 2027-12-31 16:59:59 UTC. Booking tạo trước 17:00 UTC rồi webhook sau 17:00 UTC vẫn có rủi ro Stars theo năm xử lý vì sepayPaymentService.ts:20-22,30-35 lấy spend trước UPDATE và expiresAt theo now.

seatHoldCleanupRepository.ts:2-12 và rateLimit.ts:8-19 chỉ cleanup lazy. wrangler.jsonc không có triggers.crons, worker.ts chỉ có fetch. Không có DELETE bookings hoặc booking_combos trong functions. Giả định 1.000 khách/ngày có thể để lại khoảng 1.000 booking EXPIRED mới/ngày nếu không có request chạm cleanup.

#### Route matrix

Có 42 route chính xác, 23 GET, 16 POST, 2 PATCH, 1 DELETE. 24 yêu cầu session, 1 optionalAuth, 1 API-key webhook và 16 public hoặc cookie optional. app.ts:21-35 đăng ký route, app.ts:37-40 là fallback.

Ma trận đầy đủ 42 route, mã nguồn và nhận xét được giữ nguyên trong Phụ lục A bên dưới. Điểm blocker đã xác minh tại bookingRouteShared.ts:46-49, nơi STAFF được coi như ADMIN khi assert owner.

#### Webhook

webhooks.ts:30-45 giới hạn body 32768 bytes. webhooks.ts:8-16 yêu cầu amount finite, dương và <=500.000.000. webhooks.ts:18-22 dùng XOR loop thay vì timingSafeEqual. paymentRepository.ts:16-22 và migration 0005:7 unique sepay_tx_id giúp duplicate cùng provider idempotent. sepayPaymentService.ts:33-54 vẫn push voucher increment và Stars insert vào batch sau conditional booking update. Khi booking hết hạn hoặc webhook cạnh tranh, side effect có thể xảy ra dù booking update changes=0.

#### Error contract và P2

113 vị trí ApiError, 62 mã unique. errorMapper.ts có 15 nhánh tên riêng. 47 mã thiếu nhánh riêng gồm INVALID_VOUCHER_VALUE, MOVIE_NOT_FOUND, ROOM_NOT_FOUND, ROOM_CINEMA_MISMATCH, SHOWTIME_CONFLICT, VOUCHER_EXISTS, VOUCHER_NOT_FOUND, MANUAL_CHECKIN_ADMIN_ONLY, SERVER_MISCONFIGURED, INVALID_QR, VALIDATION_ERROR, MANUAL_CHECKIN_REASON_REQUIRED, BOOKING_NOT_FOUND, TICKET_NOT_PAID, CHECKIN_TOO_EARLY, CHECKIN_EXPIRED, PAYMENT_ALERT_NOT_FOUND, INVALID_JSON, INVALID_SHOWTIME_DATE, INVALID_VOUCHER_DATES, NOT_FOUND, INTERNAL_ERROR, INVALID_CREDENTIALS, INVALID_COMBO, INVALID_STARS_AMOUNT, SHOWTIME_NOT_FOUND, VOUCHER_ALREADY_USED, BOOKING_NOT_PENDING, INVALID_SWEETBOX_PAIR, UNSUPPORTED_PAYMENT_METHOD, INVALID_QUERY, INVALID_TAB, QUERY_TOO_LONG, ARTICLE_NOT_FOUND, INVALID_CATEGORY, PROMOTION_NOT_FOUND, DB_UNAVAILABLE, INVALID_SEAT_CODE, INVALID_SEAT, ORPHAN_SEAT, INVALID_VOUCHER, VOUCHER_INACTIVE, VOUCHER_NOT_STARTED, VOUCHER_EXPIRED, VOUCHER_EXHAUSTED, VOUCHER_MIN_ORDER và PAYLOAD_TOO_LARGE. Fallback dynamic seat code nằm seatValidation.ts:12.

LoginForm.tsx:25, RegisterForm.tsx:47, ForgotPasswordForm.tsx:25 và AdminCheckinTab.tsx:33-36,118 đọc error.message trực tiếp. errorMapper.ts:40-44 chặn SQLITE_ nhưng errorMapper.ts:77-80 còn trả raw sanitized message.

P2 Not Found, invalid booking toast, U22 có coords và Reviews blog đã fix tại MovieDetailPage.tsx:34-50, useBookingFlowSync.ts:85-90, U22Page.tsx:22-33 và ReviewsPage.tsx:17-44. Premium hall chưa đủ ảnh ngữ cảnh tại PremiumHallPage.tsx:7-12,46-68. Galaxy Cinema còn tại migrations/0002_seed_data.sql:8-30 và :6064, src/shared/api/mocks/banners.json:84, bookingRouteShared.ts:59 và scripts/generate-seed.mjs:44. Step5Confirm.tsx:35,58 và AdminCheckinTab.tsx:108 còn thiếu natural seat sort. TicketSummarySidebar.tsx:77-82, MemberTicketsTab.tsx:92-95 và Step5Confirm.tsx:54-58 chưa hiển thị cinema address.

### Kết quả test cuối cùng

| Lệnh | Kết quả thật |
|---|---|
| npm run typecheck | Exit 0 |
| npm run test | Exit 0, 10 files, 37/37 tests, 492 ms |
| npm run build x2 | Exit 0 ở cả hai lần, hash và bundle giống nhau |
| npm run test:e2e | Exit 1, 2 pass, 4 fail, 4 phút 8 giây |
| node e2e/helpers/cleanupD1.mjs | Exit 0, test_users=0, test_bookings=0, test_vouchers=0, test_showtimes=0, rate_limits=0 |
| git status --short | Chỉ có báo cáo này và báo cáo cũ chưa theo dõi |

E2E fail cụ thể

- e2e/02-guest-quickbooking-and-seat-rules.spec.ts:84 timeout chờ 20 ★.
- e2e/03-checkout-f5-recovery-and-cancel.spec.ts:21 timeout chờ Bắt đầu khám phá.
- e2e/04-sepay-webhook-and-member.spec.ts:26 timeout chờ Bắt đầu khám phá.
- e2e/05-admin-rbac-checkin-and-alerts.spec.ts:26 timeout chờ Bắt đầu khám phá.

e2e/01 và e2e/06 pass. Các test fail dừng trước assertClean nên không được suy ra toàn suite có 0 console/pageerror/5xx.

### Gap Admin

Schema hiện có showtimes.status và combos.is_active tại 0001_init_schema.sql:44-74. Thiếu audit_logs, webhook_logs, users.is_active/disabled_at, movies.is_featured, bookings.seat_snapshot và paid_at. Admin API chưa có page, limit, total, search, status, dateFrom/dateTo contract. AdminPage có chunk riêng 19.700 B nhưng cần AdminLayout và route con lazy. GET /api/health tại health.ts:6-12 chạy SELECT 1, trả DB_UNAVAILABLE 503 khi lỗi. Không có request correlation.

## 3 tầng hành động

### Tầng 1 bắt buộc trước khi build Admin

- P0 sửa bookingRouteShared.ts:46-49 để STAFF không owner bypass, không cho xem QR/hủy booking ngoài owner.
- P0 sửa sepayPaymentService.ts:33-54 để voucher và Stars chỉ ghi khi conditional booking update thành công, thêm race tests.
- P1 sửa registration flow khiến 02–05 timeout ở 20 ★ và Bắt đầu khám phá.
- P1 map 47 mã lỗi hoặc fallback cố định tiếng Việt, bỏ direct error.message.
- P1 schema hóa path params, tăng rate-limit cho password, Stars, hold, booking và Admin write.

### Tầng 2 hardening

Thêm Cron cleanup, requestId structured logs không PII, index status + created_at sau benchmark, chốt webhook boundary 17:00 UTC, tách doanh thu theo ngày VN, sửa premium images/brand/address/sort, thêm public/_redirects và robots.txt, rà camera policy.

### Tầng 3 Admin roadmap

Tạo audit_logs, webhook_logs, users lifecycle, movies.is_featured, bookings.seat_snapshot/paid_at. Chuẩn list pagination. Tách lazy AdminLayout và route con dashboard/orders/checkin/alerts/catalog/users/audit. Mở rộng feedback dialog queue và portal.

## 4. Xác nhận read-only

Không sửa src, functions, migrations, public, index.html, package.json, wrangler.jsonc hoặc e2e. D1 temp đã xóa. Không in secret.
## Phụ lục A · Ma trận 42 route và bằng chứng chi tiết từ báo cáo trước
Phần dưới đây là báo cáo trước để truy nguyên source evidence. Số liệu E2E, cleanup, verdict và score trong phần cũ chỉ có giá trị lịch sử, không thay thế phần canonical ở đầu file.
# CINEMAVERSE · Kiểm toán trước khi xây dựng Admin Production
## 1. Executive Verdict
**CẦN 1 SPRINT GIA CỐ NỀN TẢNG TRƯỚC.** Lỗi có tác động trực tiếp tới khách mua vé đã tái hiện trên SQLite. Đơn hết hạn trong lúc xác nhận thanh toán vẫn tiêu voucher và ghi Stars. Ngoài ra, STAFF có quyền hủy đơn PENDING của khách và dữ liệu mẫu chứa **5.406 cặp suất liền kề chồng giờ**. Ưu tiên bảo toàn tiền, vé và quyền thao tác trước khi mở rộng giao diện.

**Mốc kiểm toán** · `main@a44282d`, 31/12/2026 (UTC+7), Windows, Node 24.10.0, npm 11.19.0. Chỉ kiểm tra repo, Worker và D1 local. Không truy cập D1 remote, chuyển tiền thật hay deploy. Đề bài đánh số 7 mục và yêu cầu 8 điểm, nên tách mục 2 thành hiệu năng D1 và tính toàn vẹn giao dịch. Điểm là đánh giá kỹ thuật theo bằng chứng bên dưới, độc lập với tỷ lệ test đạt.

| Trụ cột | /100 | Căn cứ quyết định |
|---|---:|---|
| 1 · Kiến trúc và phụ thuộc | 83 | Build lặp ổn định, còn import tương đối, mã thừa và logic trong UI. |
| 2a · D1, migration và truy vấn | 69 | 13/13 chạy được, 16 kế hoạch quét bảng, một cặp index tương đương, lịch sử vượt giới hạn bind. |
| 2b · Giao dịch, sổ cái và thời gian | 40 | Sai lệch Stars và voucher đã tái hiện, rủi ro mất tiến trình đối soát, lịch chiếu chồng nhau. |
| 3 · Phân quyền và bảo mật | 61 | 10/10 route Admin có chặn vai trò, quyền ở route đơn hàng chưa khớp chính sách. |
| 4 · Hợp đồng API và storefront | 75 | 4/6 nhóm P2 đạt mục tiêu chính, 47 mã lỗi thiếu xử lý riêng. |
| 5 · Vận hành và giám sát | 54 | Health hoạt động, thiếu mã truy vết, cảnh báo giao dịch kẹt và tác vụ định kỳ. |
| 6 · Nền móng Admin | 46 | Có ba tab và chunk riêng, thiếu phân trang, audit, vòng đời và ranh giới dữ liệu. |
| 7 · Kiểm định local | 88 | 37/37 unit và 6/6 E2E, còn thiếu trường hợp cạnh tranh, dữ liệu lớn và mốc năm mới. |
## 2. Bảng kết quả thực đo
| Kiểm định | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| `npm run typecheck` | Exit 0 · 4,869 s | `tsconfig.functions.json:1–9` mở rộng `tsconfig.json:13–22`, strict, noUnusedLocals/Parameters, alias `@/*`. Include src, functions, scripts, không gồm e2e. |
| `npm run test` | Exit 0 · 2,086 s | Vitest 10 tệp, 37/37. `package.json:14–16` tách E2E. |
| `npm run build` lần 1 | Exit 0 · 7,665 s | 1.795 module, 37 tệp dist, 31 asset, 784.702 B raw, 245.879 B gzip, 0 map. |
| `npm run build` lần 2 | Exit 0 · 7,435 s | Cùng cả 6 số. SHA-256 danh sách đường dẫn dist kèm kích thước, gzip và hash từng asset đều là `265209422b4900cd686f1ff545cbf66e0a73786ffaea01058355f0ec2bc82c36`. |
| `npm ls hono react zod wrangler --depth=0` và `npm audit --omit=dev` | Exit 0 · `found 0 vulnerabilities` | Hono 4.13.28, React 19.3.1, Zod 4.6.7, Wrangler 4.177.0. `package.json:25,28,32,48`. Audit production không bao gồm Wrangler dev. |
| `npx wrangler d1 migrations apply galaxy-cinema-db --local --persist-to .audit-d1-run -y` | Exit 0 · 29,784 s | SQLite mới, 0001–0013 theo tên, 0 lỗi cú pháp hay trùng tên. Chạy chéo trên `.audit-d1-temp` và SQLite 3.50.4 trong RAM. 18 bảng ứng dụng, 25 index khai báo, 0 trùng cột, `integrity_check=ok` trong RAM, `foreign_key_check=[]` cả RAM và D1 local. Còn trùng chức năng index ở B1. |
| `EXPLAIN QUERY PLAN` | Exit 0 · 115/115 | 101 vị trí SQL, 107 kế hoạch khi mở rộng biến thể, 8 giả lập Admin. Chi tiết ngay dưới. |
| `git ls-files` và TypeScript Compiler API | Exit 0 · 300 tệp gốc | 154 TS, 88 TSX, kể cả 11 tệp trong `__tests__`. 5 TS quá 120 dòng, 0 TSX quá 150. |
| `npm run test:e2e` | Exit 0 · 75,182 s | Chromium 1 worker, 6/6. Trên 6 page chính, console.error ngoài bộ lọc / pageerror / HTTP ≥500 đều **0/0/0**. `e2e/helpers/testUtils.ts:15,24–59` bỏ lỗi tải HTTP 400/401/403/404/409. `assertClean` tại spec 01–06 dòng 205, 207, 138, 168, 180, 116. Page phụ ở 02 và 04 không được theo dõi toàn bộ. |
| `node e2e/helpers/cleanupD1.mjs` | Exit 0 · 3,357 s | 5/5 bộ đếm bằng 0, xem mục 6. |

**Đo bundle.** Hai lần build trong bảng đều dùng `Σ gzipSync(file).length` mặc định trong `dist/assets`. Cặp sơ bộ 7,503 s và 7,544 s cũng exit 0, chênh lệch danh sách 0. `package.json:11` chạy `scripts/clean-dist.mjs:4–13` trước `tsc -b` và Vite. `vite.config.ts:13–23` đặt `emptyOutDir`, chia React, Query, icons. Không thấy chunk cũ. Entry JS 331.649/104.334 B raw/gzip, AdminPage 19.700/6.011 B. Trình duyệt không tải AdminPage trong lượt duyệt khách, tải đúng 1 chunk khi mở `/admin`. Vite không ghi rõ `sourcemap: false` và không cấu hình bỏ console/debugger. Chuỗi log `CINEMAVERSE render error` của `src/shared/ui/ErrorBoundary.tsx:20` còn trong `index-Cl64iWa8.js`.

**Hono.** Bản cài nằm ngoài phạm vi [basicAuth/bearerAuth <4.11.10](https://github.com/advisories/GHSA-gq3j-xvxp-8hrf) và các cảnh báo serveStatic [<4.12.4](https://github.com/advisories/GHSA-q5qw-h33p-qvwr), [<4.12.12](https://github.com/advisories/GHSA-wmmm-f939-6g9c), [4.12.4 đến trước 4.13.11](https://github.com/advisories/GHSA-5r4p-p66f-jhc7). Đối chiếu GitHub Advisory Database cho npm/hono. `rg 'basicAuth|bearerAuth|serveStatic' functions` không có kết quả. `functions/worker.ts:9–15` chuyển tệp tĩnh cho ASSETS. Kết luận chỉ áp dụng cho các cảnh báo đã đối chiếu.
### D1 và các truy vấn nóng
Dùng `node node_modules/wrangler/bin/wrangler.js d1 execute galaxy-cinema-db --local --json --command "EXPLAIN QUERY PLAN …"`. Trích SQL từ AST, thay bind bằng literal thử, danh sách IN 2 phần tử, 5 biến thể lịch và 3 tab phim. Chỉ lập kế hoạch cho SQL ghi. CLI không bind dấu `?` trần, đã chạy lại với giá trị mẫu. D1 từ chối `sqlite_version()` và `integrity_check` nên hai số này lấy từ SQLite độc lập. **16** kế hoạch có `SCAN <bảng>`, **4** duyệt index, **3** `SCAN CONSTANT ROW`, **25** dùng B-tree tạm (có giao nhau). Kế hoạch không đo độ trễ hay số dòng đọc thực tế.

Đường dẫn được rút gọn theo thư mục. Repository thuộc `functions/api/repositories/`, route thuộc `functions/api/routes/`, helper backend thuộc `functions/api/lib/`. Tên auth.ts trong bảng là routes/auth.ts. Tham chiếu E2E dùng số thứ tự tiền tố spec. Số đầu migration chỉ đúng một tệp SQL trong `migrations/`.

| Truy vấn hiện tại | Kết quả EXPLAIN rút gọn |
|---|---|
| `showtimeRepository.ts:41–79` · mặc định, vùng, rạp, phim, đủ bộ lọc | `MATERIALIZE sold`, `MULTI-INDEX OR` dùng `idx_bookings_status_exp`, `idx_booking_seats_booking_id`, B-tree GROUP BY. `SEARCH s USING INDEX idx_showtimes_status_date_time` theo status + ngày, chỉ theo status nếu riêng rạp hoặc phim. CTE tính cả ghế ngoài tập suất đích. LIMIT 300 chỉ khi không có bộ lọc chính. |
| `seatHoldQueryRepository.ts:28,42,49`, `bookingLifecycleRepository.ts:15–18` | PK suất, phòng, phim. `SEARCH bs USING INDEX idx_booking_seats_showtime`, `SEARCH seat_holds USING INDEX idx_seat_holds_showtime_exp`. Đơn đang chờ dùng `idx_bookings_user_status_exp` và sort tạm. |
| `bookingReadRoutes.ts:17,39,52–54`, `memberRepository.ts:47–68,89–91` | `sqlite_autoindex_bookings_2` theo mã, `idx_bookings_user` theo người, index booking_id của ghế/combo. Lịch sử Stars dùng `idx_stars_ledger_user_exp` và sort tạm. |
| `userStarsRepository.ts:7–35`, `starsRedeemRepository.ts:77–82` | Số dư và phần giữ dùng index user/expiry và user/status/expiry. Chi năm dùng `idx_bookings_user (user_id=? AND created_at>? AND created_at<?)`. Hai `SCAN CONSTANT ROW` và một ở `health.ts:8` không đọc trọn bảng. |
| `adminPaymentRepository.ts:19–22`, `seatHoldCleanupRepository.ts:5–10` | `SEARCH p USING INDEX idx_payment_transactions_status` kèm sort tạm. Xóa ghế và đổi trạng thái quá hạn dùng index booking_id và `idx_bookings_status_exp`. |

Ý nghĩa của **16 kế hoạch quét bảng** trên D1 local phụ thuộc vào kích thước bảng và tần suất gọi.

| Output | Vị trí | Hướng xử lý |
|---|---|---|
| `SCAN bookings`, `SCAN b`, `SCAN stars_ledger` | `adminStatsRepository.ts:8–11`, `adminCheckinRepository.ts:17–21`, `adminPaymentRepository.ts:59–60` | Tách KPI theo khoảng và tổng hợp sẵn. Chuẩn hóa mã trước khi so bằng, tránh upper trên cột. Đo index ledger theo booking_id, type. |
| `SCAN seat_holds` ×2 | `seatHoldCleanupRepository.ts:3`, `seatHoldMutationRepository.ts:31` | Đo index riêng expires_at và user_id. |
| `SCAN users` ×2, `SCAN vouchers` ×2 | `userRepository.ts:33,50`, `bookingRepository.ts:54–55`, `adminCatalogVoucherRepository.ts:53` | lower(email), upper(code) và điều kiện phone chưa khớp index một phần. Chuẩn hóa dữ liệu và đối chiếu lại kế hoạch. |
| `SCAN movies` ×3 | `adminCatalogMovieRepository.ts:13`, `movieRepository.ts:73` (IMAX), `:91–102` (tìm kiếm) | Tìm kiếm hiện tải cả bảng, lọc trong JS rồi cắt 20. Phân trang, thử cột tìm kiếm chuẩn hóa khi catalog lớn. |
| `SCAN combos` ×2, `SCAN articles`, `SCAN banners` | `bookingRepository.ts:45`, `contentRepository.ts:13,36,46` | Danh mục nhỏ có thể chấp nhận. Đo theo dữ liệu thật trước khi thêm index. |

Bốn kế hoạch duyệt index gồm `adminStatsRepository.ts:24–27` (10 đơn gần nhất, `idx_bookings_created_at`), `adminCatalogVoucherRepository.ts:14` (PK code), `cinemaRepository.ts:22` (region) và tìm SĐT bên dưới. LIMIT 10 có thể dừng sớm.

| 8 giả lập Admin · đơn sắp theo b.created_at DESC, b.id DESC, LIMIT 20 OFFSET 40 | Quan sát |
|---|---|
| 1–3 · `bookings b JOIN users u ON u.id=b.user_id` với `u.phone=?`, thêm status, hoặc thêm `u.phone IS NOT NULL AND trim(u.phone)!=''` | Lần lượt `SCAN b USING INDEX idx_bookings_created_at`, `SEARCH b USING INDEX idx_bookings_status_exp`, `SEARCH u USING INDEX idx_users_phone_unique` rồi `idx_bookings_user`. Cả ba phải sort tạm. Điều kiện index ở `0008:7–9`. |
| 4–5 · `b.booking_code=?` hoặc `b.status='PAID'` | Mã dùng unique `sqlite_autoindex_bookings_2`. Trạng thái dùng `idx_bookings_status_exp` và B-tree ORDER BY. |
| 6–8 · SUM(b.total_amount) với PAID nối showtimes, nhóm ngày VN/rạp/phim, thêm lọc rạp + phim, hoặc theo ngày chiếu | Tháng 12/2026 dùng `created_at` trong [30/11 17:00, 31/12 17:00) UTC, hoặc `show_date` 01–31/12. Cả 3 dùng `idx_bookings_status_exp (status=?)`, PK suất và B-tree GROUP BY. Đây là giá trị đơn theo ngày tạo hoặc suất, chưa phải dòng tiền thực nhận. |
### Tám bất biến và giới hạn của phép đo
Đếm theo `docs/qa-audit/REDTEAM_CHAOS_STRESS_REPORT.md:78–93` bằng truy vấn mới trên D1 local sau cleanup. Đo lại cùng bộ điều kiện với một đơn PAID có ghế, voucher, QR, payment và Stars trong SQLite độc lập. Mỗi cột dưới ghi số vi phạm.

| Tập dữ liệu | PAID thiếu ghế | Đơn hủy/hết hạn/hoàn còn ghế | Trùng ghế PAID/PENDING | Stars khả dụng âm | Vượt max_usage > 0 | PAID thiếu QR hoặc thanh toán khớp | Sai rạp của phòng | Trùng giờ bắt đầu/phòng |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| D1 local · 0 users, 0 bookings, 0 dòng ledger, 0 payments, 0 holds, 2 vouchers, 6.307 suất | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| SQLite RAM · sau khi nhận 110.000 cho đơn 100.000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Số dư dùng tổng delta còn hạn trừ Stars đang giữ, trước khi chặn âm bằng `Math.max`. Thanh toán khớp gồm MATCHED và OVERPAID_MATCHED. Các số 0 không chứng minh an toàn khi cạnh tranh. Tám điều kiện chưa phát hiện bút toán trên đơn chưa PAID hoặc chồng khoảng chiếu. Dữ liệu thử dùng Node `node:sqlite` trong RAM, nạp đủ 13 migration, chuyển TS bằng `transpileModule` và gọi các hàm repository/service gốc qua adapter `prepare/bind/batch` với giao dịch SQLite. Không mô phỏng độ trễ mạng, lịch xử lý phân tán hay chuyển tiền ngoài hệ thống.

**Thứ tự migration và FK.** `0005:1–27,38` chuyển bảng payment, `0006:3–18` dọn giờ trùng trước khi unique, `0007:1–3` dùng INSERT OR IGNORE sau unique, `0008:4–15` thêm hạn Stars, `0010:1–2` thêm chủ voucher, `0013:4–25` cập nhật seed. Chạy từ trắng không phát hiện phụ thuộc thiếu theo thứ tự chuẩn. `0006` giữ suất đã có đơn, nên phải kiểm tra slot cũ trước khi nâng DB có dữ liệu. `0001:120–128`, `0010:1` và `0005:13–15` lần lượt thiếu FK cho `stars_ledger.booking_id`, `vouchers.owner_user_id` và `payment_transactions.resolved_by`. Hai anti-join đầu trả 0 orphan. `bookings.showtime_id` tại `0001:146` đã chặn xóa suất có đơn khi FK bật.

**Giờ nghiệp vụ.** Quét functions và migrations có 33 lời gọi SQL (31 + 1 + 1) `datetime('now',…)`, `date('now',…)` hoặc `strftime('%Y',…)` tính cả lồng nhau. TTL và thời điểm ghi dùng UTC ở `rateLimit.ts:10–17`, `userRepository.ts:87–98`, `seatHoldMutationRepository.ts:15–40`, `seatHoldCleanupRepository.ts:3–10`, `bookingCreationRepository.ts:24,46`, `adminCheckinRepository.ts:47` và `adminPaymentRepository.ts:65`. `adminStatsRepository.ts:8–11` đếm đơn tạo hôm nay cho mọi trạng thái theo +7 và cộng PAID toàn kỳ. Không có lọc doanh thu ngày trong API hiện tại.
- `loyaltyPolicy.ts:16–24,34–50` + `userStarsRepository.ts:29–40` trả Star/G-Star/G-Star/X-Star ở 1.999.999 / 2.000.000 / 3.999.999 / 4.000.000 đồng. Năm VN 2026 chạy từ 31/12/2025 17:00:00 đến 31/12/2026 16:59:59 UTC. Cả `getVnNowDate` và SQLite +7 chuyển sang 2027 lúc 17:00:00 UTC. Điểm lệch giây cuối và cách ghi nhận đơn qua năm ở B2.
- `time.ts:8–49` đổi suất 01/01/2027 00:10 VN thành 31/12/2026 17:10Z. Còn 15 phút cho đặt, 14 phút trả false. Check-in từ 60 phút trước đến 30 phút sau giờ bắt đầu. D1 có 0 phim kết thúc sang ngày khác trong seed, nên phép thử qua nửa đêm chỉ xác nhận helper. Lịch mặc định chỉ lấy ngày VN hiện tại (`showtimeRepository.ts:61–64`).
## 3. Ma trận kiểm toán toàn bộ API routes
42 khai báo Hono, gồm 23 GET, 16 POST, 2 PATCH và 1 DELETE theo AST. `functions/api/app.ts:21–40` đăng ký các nhóm dưới `/api`. Không tính HEAD ngầm định hoặc fallback 404. R = `requireAuth`, A = ADMIN, S = STAFF. `middleware/auth.ts:10–43` tra session từ DB. “Tài khoản hiện tại” áp dụng cho mọi vai trò đã đăng nhập, thao tác theo user của phiên.

`Có*` nghĩa là có kiểm tra nguồn toàn cục, xem B3. GET không áp dụng CSRF, riêng hai GET đơn có dọn TTL. Rate-limit chỉ tính tại ứng dụng, cửa sổ 15 phút (`rateLimit.ts:4–30`). Cột Zod dùng “—” khi không có input nghiệp vụ và “thiếu” cho tham số đường dẫn chưa được kiểm tra bằng schema.

| Method + path | Auth | Role | CSRF | Rate-limit | Zod | Nguồn trong routes/ |
|---|---|---|---|---|---|---|
| `GET /api/admin/movies` | R + role | A | — | Không | — | `adminCatalogRoutes.ts:25` |
| `POST /api/admin/movies` | R + role | A | `Có*` | Không | Body phim | `adminCatalogRoutes.ts:26` |
| `POST /api/admin/showtimes` | R + role | A | `Có*` | Không | Body suất | `adminCatalogRoutes.ts:27` |
| `GET /api/admin/vouchers` | R + role | A | — | Không | — | `adminCatalogRoutes.ts:32` |
| `POST /api/admin/vouchers` | R + role | A | `Có*` | Không | Body voucher | `adminCatalogRoutes.ts:33` |
| `PATCH /api/admin/vouchers/:code` | R + role | A | `Có*` | Không | Body, thiếu code | `adminCatalogRoutes.ts:44` |
| `POST /api/admin/checkin` | R + role | A và S (S chỉ QR) | `Có*` | Không | Body soát vé | `adminCheckinRoutes.ts:11` |
| `GET /api/admin/stats` | R + role | A và S | — | Không | — | `adminDashboardRoutes.ts:8` |
| `GET /api/admin/payment-alerts` | R + role | A và S | — | Không | — | `adminPaymentRoutes.ts:9` |
| `POST /api/admin/payment-alerts/:id/resolve` | R + role | A | `Có*` | Không | Body, thiếu id | `adminPaymentRoutes.ts:12` |
| `POST /api/auth/register` | Không | Mọi người | `Có*` | 5/IP | Body đăng ký | `auth.ts:33` |
| `POST /api/auth/login` | Không | Mọi người | `Có*` | 10/IP và email | Body đăng nhập | `auth.ts:76` |
| `POST /api/auth/logout` | Đọc cookie nếu có | Mọi người | `Có*` | Không | — | `auth.ts:102` |
| `GET /api/auth/me` | R | Đã đăng nhập | — | Không | — | `auth.ts:109` |
| `POST /api/auth/forgot-password` | Không | Mọi người | `Có*` | 10/IP và email | Body email | `auth.ts:111` |
| `GET /api/bookings/:code/status` | R | Chủ đơn, A, S | — | Không | Không, code | `bookingReadRoutes.ts:13` |
| `GET /api/bookings/:code` | R | Chủ đơn, A, S | — | Không | Không, code | `bookingReadRoutes.ts:30` |
| `POST /api/bookings/quote` | R | Tài khoản hiện tại | `Có*` | Không | Body báo giá | `bookingWriteRoutes.ts:60` |
| `POST /api/bookings` | R | Tài khoản hiện tại | `Có*` | Không | Body tạo đơn | `bookingWriteRoutes.ts:66` |
| `POST /api/bookings/:code/cancel` | R | Chủ đơn, A, S | `Có*` | Không | Không, code | `bookingWriteRoutes.ts:86` |
| `GET /api/movies` | Không | Mọi người | — | Không | tab, q thủ công | `catalog.ts:13` |
| `GET /api/movies/:slug` | Không | Mọi người | — | Không | Không, slug | `catalog.ts:23` |
| `GET /api/cinemas` | Không | Mọi người | — | Không | — | `catalog.ts:28` |
| `GET /api/showtimes` | Không | Mọi người | — | Không | Query chuỗi | `catalog.ts:29` |
| `GET /api/combos` | Không | Mọi người | — | Không | — | `content.ts:7` |
| `GET /api/banners` | Không | Mọi người | — | Không | — | `content.ts:8` |
| `GET /api/promotions` | Không | Mọi người | — | Không | — | `content.ts:9` |
| `GET /api/promotions/:slug` | Không | Mọi người | — | Không | Không, slug | `content.ts:10` |
| `GET /api/articles` | Không | Mọi người | — | Không | Không, category thủ công | `content.ts:15` |
| `GET /api/articles/:slug` | Không | Mọi người | — | Không | Không, slug | `content.ts:20` |
| `GET /api/geo` | Không | Mọi người | — | Không | Không, mock local thủ công | `geo.ts:20` |
| `GET /api/health` | Không | Mọi người | — | Không | — | `health.ts:6` |
| `GET /api/member/tickets` | R | Tài khoản hiện tại | — | Không | — | `member.ts:22` |
| `GET /api/member/stars-history` | R | Tài khoản hiện tại | — | Không | — | `member.ts:28` |
| `GET /api/member/stars` | R | Tài khoản hiện tại | — | Không | — | `member.ts:34` |
| `POST /api/member/stars/redeem` | R | Tài khoản hiện tại | `Có*` | Không | Body gói Stars | `member.ts:44` |
| `POST /api/member/change-password` | R | Tài khoản hiện tại | `Có*` | Không | Body mật khẩu | `member.ts:52` |
| `PATCH /api/member/profile` | R | Tài khoản hiện tại | `Có*` | Không | Body hồ sơ | `member.ts:64` |
| `GET /api/showtimes/:id/seats` | optionalAuth | Mọi người | — | Không | Không, id và holdToken | `seats.ts:29` |
| `POST /api/showtimes/:id/seats/hold` | R | Tài khoản hiện tại | `Có*` | Không | Body, thiếu id | `seats.ts:40` |
| `DELETE /api/showtimes/:id/seats/hold` | R | Tài khoản hiện tại | `Có*` | Không | Body, thiếu id | `seats.ts:98` |
| `POST /api/webhooks/sepay` | Apikey | SePay | Miễn | Không | Body SePay | `webhooks.ts:30` |

**Đọc theo chủ sở hữu.** `member.ts:22–80` lấy user.id từ phiên. `bookingReadRoutes.ts:20–26,47–51` và `bookingWriteRoutes.ts:90–96` gọi `bookingRouteShared.ts:46–49`. Không thấy đường bỏ qua chủ đơn cho MEMBER trong các handler này. Quyền mở rộng của S ở A3 là điểm cần thu hẹp. `adminCatalogRoutes.ts:24` giới hạn toàn nhóm catalog cho A. `adminPaymentRoutes.ts:12` giới hạn resolve cho A. Không có endpoint sửa role hoặc xem audit. Kết luận dựa vào mã và test có sẵn. Chưa chạy mọi tổ hợp tài khoản.
## 4. Lỗi và rủi ro theo ưu tiên
### Nhóm A — Bắt buộc vá trước khi build Admin
| Mã và mức độ | Bằng chứng | Cách xử lý và tiêu chí nghiệm thu |
|---|---|---|
| **A1 · Nghiêm trọng** · Ghi Stars và voucher khi đơn chưa PAID | `sepayPaymentService.ts:33–62` kiểm tra số dòng PAID sau batch. [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) hoàn tác khi câu lệnh lỗi. UPDATE giao dịch có ràng buộc nhưng ba lệnh voucher/REDEEM/EARN không cùng điều kiện. Trong RAM, cho đơn hết hạn sau khi đọc, ngay trước xử lý khớp tiền. Kết quả `PENDING`, `LATE_PAYMENT_NEEDS_REFUND`, used_count **1 → 2**, REDEEM **−20**, EARN **+3**. | Đánh dấu giao dịch thắng bằng định danh thanh toán duy nhất trên đơn. Mọi thay đổi quota, số dư, QR và trạng thái phải phụ thuộc cùng kết quả trong batch. UPDATE 0 dòng không tự gây rollback. Test hết hạn, hủy, hết quota và 2 mã chuyển khoản cùng đơn. Nhánh thua phải có 0 biến động. |
| **A2 · Cao** · Webhook kẹt sau lần nhận đầu | `paymentRepository.ts:10–22` ghi RECEIVED trước xử lý. `webhooks.ts:44–69` trả duplicate ngay khi insert bị bỏ qua. `adminPaymentRepository.ts:6,19–22` không liệt kê RECEIVED. Thử dừng sau ghi nhận, nhận lại cùng ID cho `true → false`, vẫn RECEIVED, 0 cảnh báo mở. | Chỉ trả kết quả cũ cho trạng thái kết thúc. Lưu lần thử, thời điểm nhận việc và kết quả. Khôi phục RECEIVED quá hạn có kiểm soát. Dừng và chạy lại ở mỗi bước phải kết toán đúng một lần. |
| **A3 · Cao** · STAFF vượt phạm vi nghiệp vụ | `bookingRouteShared.ts:46–49` cho STAFF qua cả đọc và hủy của người khác ở `bookingWriteRoutes.ts:86–96`. `bookingReadRoutes.ts:23–26,50,71` trả QR vé PAID. `adminDashboardRoutes.ts:8` và `adminStatsRepository.ts:8–11,30` trả doanh thu. `adminCheckinRoutes.ts:17–25` đã cấm soát thủ công cho STAFF. | Tách quyền đọc bản rút gọn, xem QR cá nhân, hủy và xem tài chính. Chặn STAFF hủy hộ và đọc QR người khác. Kiểm thử ma trận bằng 2 chủ đơn, STAFF, ADMIN và khách, xác nhận API, dữ liệu trả về và số dòng thay đổi. |
| **A4 · Cao** · Đối soát và hoàn tiền nhập nhằng | `adminPaymentRepository.ts:50–86` kiểm tra unresolved trước batch, không giới hạn nhóm cảnh báo khi resolve, UPDATE chỉ theo id. `AdminPaymentAlertsPanel.tsx:39–51` báo hoàn thành bất kể `refunded`. Thử giao dịch trễ trả false. Thử đơn PAID dư 10.000 cho kết quả REFUNDED toàn vé, 0 ghế, REFUND −3 đúng số đã EARN, REDEEM −20 và lượt voucher vẫn giữ. `e2e/05-admin-rbac-checkin-and-alerts.spec.ts:115–128` chỉ xác nhận cảnh báo biến mất sau thao tác. | Tách xác nhận trả tiền dư/trễ, hoàn toàn vé và đóng cảnh báo. Khóa theo trạng thái, resolved_at, điều kiện đã soát, yêu cầu chứng từ và ghi audit. Trả xung đột cho lần cập nhật thua. Chỉ hiện kết quả thực, chốt chính sách trả Stars đã dùng và quota. Hiện chỉ ghi nhận nội bộ, chưa chứng minh tiền đã trả qua ngân hàng. |
| **A5 · Cao** · Bán chồng lịch một phòng | `0006:17–18` chỉ unique giờ bắt đầu. `adminCatalogShowtimeRepository.ts:17–40` chọn phòng đầu tiên nếu thiếu roomId. `AdminShowtimeForm.tsx:22–31` tự chọn phim/rạp, cố định định dạng và giá. D1 local có **5.406/6.271** cặp liên tiếp với 0 < khoảng cách < thời lượng, trên 6.307 suất OPEN từ 29/12/2026 đến 05/01/2027. Phòng `glx-aeon-ha-dong-2d` ngày 30/12 có 10:05 (121 phút), 10:15, 10:20. Repository trong RAM từ chối giờ giống nhau nhưng nhận 10:06. | Bắt buộc chọn phòng tương thích và giá hợp lệ. Kiểm tra giao nhau theo khoảng [bắt đầu, kết thúc + thời gian dọn) trong thao tác ghi, kể cả qua ngày. Tách seed demo, rà soát dữ liệu đích trước mở bán. Đo bằng `LEAD(show_date \|\| ' ' \|\| show_time) OVER (PARTITION BY room_id ORDER BY show_date,show_time)` và chênh julianday làm tròn phút so với `movies.duration`. |
| **A6 · Cao** · Giữ ghế, hủy và đặt đơn phụ thuộc kết quả đọc cũ | `0003:9` và `0001:160–167` unique riêng từng bảng. `seatHoldMutationRepository.ts:9–46` kiểm tra ghế bán trước batch. `bookingCreationRepository.ts:21–74` xác nhận hold đúng suất/token/user/ghế/hạn bằng subquery + NOT NULL, song không kiểm tra lại đơn đang chờ và Stars trong lần ghi. `seats.ts:65–66` chỉ chặn tại lúc giữ. `bookingLifecycleRepository.ts:27–38` bảo vệ xóa ghế nhưng không trả số dòng, route vẫn báo CANCELLED. Đây là rủi ro theo mã, chưa đo đua đồng thời trên D1 remote. | Kiểm tra điều kiện ngay trong giao dịch ghi. Ràng buộc một PENDING mỗi user sau khi chuyển đơn cũ hết hạn, dự trữ Stars cùng đơn, bảo đảm hold không trùng ghế bán. Dùng changes cho kết quả hủy, trả 409 nếu đã thanh toán. |
| **A7 · Cao** · Đổi Stars và cấp voucher tách giao dịch | `starsRedeemRepository.ts:75–108` trừ có điều kiện sau khi trừ phần giữ, sau đó INSERT voucher riêng, bù ở catch. Thử bình thường 20 Stars tạo 1 voucher. Dừng giữa hai lần ghi không có bảo đảm chạy bù. `bookingWriteRoutes.ts:37–45` kiểm tra owner và dùng lại ở báo giá, `sepayPaymentService.ts:34–40` chỉ kiểm quota lúc trả. | Ghi debit và voucher trong batch liên kết bằng id nghiệp vụ, hỗ trợ gửi lại cùng yêu cầu. Kiểm tra quyền sở hữu khi đặt, giữ quota đến hết hạn hoặc xử lý hết quota rõ ràng. Kiểm thử lỗi giữa hai lần ghi, chỉ chấp nhận cả hai cùng có hoặc cùng không. |
### Nhóm B — Nên nâng cấp nền tảng ngay
| Mã và mức độ | Bằng chứng | Hành động |
|---|---|---|
| **B1 · Cao** · Dọn D1 theo lưu lượng và số bind | `rateLimit.ts:10` dọn auth_rate_limits mỗi lần giới hạn. `userRepository.ts:87` dọn phiên lúc tạo. `seatHoldCleanupRepository.ts:1–12` xóa hold, ghế và chuyển EXPIRED khi giữ, tạo, đọc đơn hoặc poll (`bookingReadRoutes.ts:14,31`). `functions/worker.ts:8–16` chỉ fetch, `wrangler.jsonc:1–25` không cron. `0005:36` và `0009:26–27` cùng index reset_at. `memberRepository.ts:47–69` nạp mọi đơn rồi IN theo ID. Thử 101 đơn cho số bind **[1,101,101]**, vượt [D1 tối đa 100](https://developers.cloudflare.com/d1/platform/limits/). | Phân trang ngay lịch sử và gom theo booking_id. Thêm scheduled handler theo lô, đo backlog và số dòng ghi, vẫn kiểm TTL khi bán. Hạn chế dọn toàn cục trên GET. Giữ lịch sử đơn theo chính sách. Bỏ một index trùng sau kiểm tra. |
| **B2 · Cao** · Mốc cuối năm và ngày voucher | `0008:13–15`, `loyaltyPolicy.ts:40–50` đặt hạn 16:59:59Z, so sánh `>` tại `userStarsRepository.ts:9,19` và `starsRedeemRepository.ts:80`. Các giây 16:59:58 / 16:59:59 / 17:00:00Z ngày 31/12/2026 cho 1/0/0. Chi tiêu tính theo created_at, EARN và thu hồi dùng năm xử lý (`sepayPaymentService.ts:30–31`, `adminPaymentRepository.ts:80`). `AdminVoucherPanel.tsx:16–17` mặc định hai ngày đều hôm nay. `voucherPricing.ts:12–13` dùng Date.parse với ngày trần từ `adminCatalogVoucherRepository.ts:39–42`. valid_to 31/12 còn giảm lúc 07:00 VN, hết lúc 07:01. | Dùng khoảng nửa mở đến 17:00Z ngày 31/12 cho Stars. Chốt năm theo paid_at hoặc quy tắc được duyệt, gắn bút toán đảo với kỳ gốc. Đổi ngày hết hạn voucher sang 00:00 VN ngày kế tiếp nếu bao gồm ngày cuối. Thử đơn giữ Stars qua giao thừa và hoàn năm sau. |
| **B3 · Cao** · CSRF, phiên và cache dùng chung | `middleware/csrf.ts:19–34` chặn cross-site và sai Origin/Referer, cho qua khi không có nguồn và không bị gắn cross-site. 18/19 route POST, PATCH hoặc DELETE qua kiểm tra này, SePay miễn. `userRepository.ts:45–47` chỉ đổi hash. `useAuthQueries.ts:84–93` không xóa ticket-detail, booking, admin. `useBookingQueries.ts:48–63` và `useAdminQueries.ts:14–19` không tách user, `src/app/App.tsx:79–80` stale 5 phút. | Kiểm nguồn bắt buộc hoặc token cho ghi bằng cookie, kiểm thử client hợp lệ. Thu hồi phiên khác khi đổi mật khẩu/role, hủy truy vấn và xóa cache riêng cùng Zustand trên logout/đổi user. Đây là nguy cơ trên máy dùng chung theo mã, chưa ghi nhận lộ dữ liệu thực. |
| **B4 · Cao** · Đầu vào và cấu hình thanh toán | `webhooks.ts:8–16,31–45` yêu cầu số hữu hạn >0 và ≤500 triệu, không yêu cầu số nguyên hay đối chiếu accountNumber, id chuỗi có thể rỗng. Kiểm ngưỡng 32.768 qua Content-Length và độ dài chuỗi sau text(), chưa bảo đảm giới hạn byte trước khi đọc. `bookingRouteShared.ts:57–61` dùng tài khoản mặc định khi thiếu cấu hình. `adminRouteShared.ts:25–35` nhận `24:60` trong thử nghiệm, `time.ts:21–22` sau đó báo `Invalid Vietnam showtime`. | Đọc luồng theo trần byte, xác nhận định danh, tiền VND nguyên và tài khoản theo hợp đồng SePay. Tạm ngừng cấp QR nếu thiếu cấu hình. Bổ sung hạn mức theo user cho thay mật khẩu, giữ ghế, đổi Stars và thao tác Admin. Giới hạn body, chuỗi, số combo (`bookingRouteShared.ts:10–15`) và path. Dùng chung kiểm tra giờ thật ở đầu vào. |
| **B5 · Vừa** · Giám sát và xử lý lỗi | `health.ts:6–12` đã SELECT 1. Worker local 200, ok=true, db=connected. Fixture D1 ném lỗi cho health 503 DB_UNAVAILABLE, movies 500 INTERNAL_ERROR. Quét 73 tệp functions cho 0 `console.*` và 0 `requestId`. `app.ts:37–41` che lỗi lạ. `paymentRepository.ts:16–20` lưu payload đã qua schema, `adminPaymentRepository.ts:19–32` trả transfer_content cả cho STAFF. | Tái sử dụng health, gắn requestId, route mẫu, status, mã lỗi, thời lượng và số dòng D1. Không ghi body, cookie, query token, SĐT, email, mã QR hay thông tin ngân hàng. Rút gọn dữ liệu STAFF, giới hạn lưu trữ. Chưa kiểm cấu hình thu log ngoài Worker. |
| **B6 · Vừa** · Chậm webhook và D1 | `useBookingQueries.ts:48–54` poll 3 giây, `Step4Checkout.tsx:30–55,108–112` cảnh báo và thử lại sau lỗi. `useBookingFlowSync.ts:33–46` xóa trạng thái chờ khi hết hạn. `httpClient.ts:72–85` không đặt timeout riêng. `MovieDetailPage.tsx:34–50` và `useBookingFlowSync.ts:85–90` gộp sự cố tải với không tìm thấy. | Chốt trạng thái với server trước khi mời đặt lại, hướng dẫn đối soát nếu đã chuyển. Giới hạn timeout, thử lại có giãn cách cho đọc, tránh tự gửi lại ghi thiếu idempotency. Phân biệt 401/404/5xx. Chưa đo thời gian chờ SePay thật. |
| **B7 · Vừa** · Xác thực và phục hồi | `cookie.ts:4–26` cookie glx_session, HttpOnly, Path=/, SameSite=Lax, 604.800 giây, Secure khi HTTPS. `crypto.ts:1–3,19–25,42,49–76` PBKDF2-SHA256 100.000 vòng, salt 16 byte, đầu ra 256 bit, token ngẫu nhiên 32 byte lưu SHA-256, phiên dùng token tra trong D1. `qrSigner.ts:34–75` dùng HMAC-SHA256 với JWT_SECRET cho vé. Mật khẩu, HMAC và `webhooks.ts:18–23` dùng XOR sau so độ dài, không gọi timingSafeEqual. `auth.ts:111–120` trả đã gửi hướng dẫn nhưng không có luồng gửi. | Ưu tiên Web Crypto verify và hàm so sánh an toàn của runtime, đo chi phí KDF trước nâng, giữ rate-limit. Kiểm tra luồng đăng nhập cho tài khoản vắng vì `routes/auth.ts:82–85` bỏ qua verify ở nhánh này. Không suy ra hằng thời gian từ JS. `adminCheckinRepository.ts:47–50` chỉ soát một lần khi PAID. Khi hỗ trợ cấp lại QR cần ràng buộc phiên bản vé. Hoàn thiện hoặc ẩn chức năng khôi phục, thêm xác thực mạnh cho Admin. |
| **B8 · Vừa** · Headers và môi trường | `public/_headers:1–7` có CSP (script/self, style unsafe-inline, img https, connect self), Permissions-Policy geolocation=(self), camera và mic tắt, HSTS 31.536.000 giây includeSubDomains, nosniff, DENY, strict-origin-when-cross-origin. Đo `/` và `/admin` có đủ sáu header, `/api/health` không có cả sáu, không có X-Robots-Tag trên ba URL. `/robots.txt` trả 200 text/html do SPA. Thiếu `public/_redirects` theo `AGENTS.md:30` nhưng Worker vẫn trả 200 khi reload (`wrangler.jsonc:6–10`, spec 01:199–203). | Tách chính sách API và asset, thêm noindex cho Admin, robots.txt và chính sách Pages nếu vẫn hỗ trợ Pages. Bổ sung frame-ancestors, object-src và kiểm khả năng thu hẹp style/img. Khi quét bằng camera cần rà soát quyền theo route. |
| **B9 · Vừa** · Hợp đồng lỗi và Round 3 | Kết quả bên dưới. `errorMapper.ts:40–44,62–80` lọc SQLITE_ và vài lỗi mạng nhưng còn trả raw. `authRouteShared.ts:12` và `adminRouteShared.ts:58` đưa lỗi Zod vào envelope. Thử schema suất rỗng nhận `Invalid input: expected string, received undefined`. `LoginForm.tsx:25`, `RegisterForm.tsx:47`, `ForgotPasswordForm.tsx:25` đọc thẳng error.message. | Dùng danh mục mã có kiểm tra CI, dịch theo trường, có fallback tiếng Việt mặc định cho lỗi lạ. 401 dùng nhánh phiên, `App.tsx:41–43` bỏ qua INVALID_CREDENTIALS ở xử lý toàn cục. Chưa quan sát SQL thô lên UI. Sửa hai nhóm P2 còn thiếu. |
| **B10 · Thấp** · Vệ sinh và độ bền bộ test | `AGENTS.md:6,8–11,19,24`. 5 tệp vượt ngưỡng kiểm toán là `e2e/01-public-and-navigation.spec.ts:206`, `02-guest-quickbooking-and-seat-rules.spec.ts:208`, `03-checkout-f5-recovery-and-cancel.spec.ts:139`, `04-sepay-webhook-and-member.spec.ts:169`, `05-admin-rbac-checkin-and-alerts.spec.ts:181`. Spec 01:192 cố định © 2026, `Footer.tsx:113` dùng năm hiện hành. `cleanupD1.mjs:16–17` xóa cả rate limits và suất dạng st- dài 11 ký tự trùng mẫu ID Admin (`adminCatalogShowtimeRepository.ts:29`). | Tách fixture và helper test, dùng đồng hồ cố định khi kiểm năm. Tách DB mỗi lượt chạy, cleanup theo ID thực tạo. Không dùng helper trên DB chia sẻ. Tách điều phối khỏi UI, chuẩn hóa alias, bỏ mã thừa sau xác nhận. |

**Cấu hình triển khai.** Không có wrangler.toml. `wrangler.jsonc:4–24` khai báo DB, ASSETS, ID tài nguyên và ba biến thanh toán rõ trong repo. ID không phải khóa xác thực. `lib/db.ts:23–31` và `package.json:18–19` khớp binding và tên DB local. `.dev.vars` ngoài Git, cả JWT_SECRET, SEPAY_WEBHOOK_SECRET, SEPAY_BANK_CODE, SEPAY_ACCOUNT_NO, SEPAY_ACCOUNT_NAME đều hiện diện và khác rỗng. Hai secret không nằm trong vars của Wrangler. Tách môi trường, xác nhận binding và secret remote trước release. Chưa kiểm tra giá trị hay đích remote.

**Đối chiếu 62 mã lỗi.** 113 vị trí `new ApiError`, 60 mã literal và 2 mã từ `seatValidation.ts:7–12`. `errorMapper.ts:17–28,55–76` xử lý riêng 15 mã backend gồm `ACTIVE_PENDING_BOOKING`, `ALREADY_CHECKED_IN`, `CSRF_FORBIDDEN`, `EMAIL_EXISTS`, `FORBIDDEN`, `INSUFFICIENT_STARS`, `INVALID_CURRENT_PASSWORD`, `MOVIE_NOT_SHOWING`, `PHONE_EXISTS`, `RATE_LIMITED`, `SEAT_HOLD_EXPIRED`, `SEAT_UNAVAILABLE`, `SHOWTIME_CLOSED`, `UNAUTHORIZED`, `VOUCHER_NOT_OWNED`. NETWORK_ERROR do client tạo. 47 mã dưới đây không có nhánh theo tên riêng, vẫn có thể nhận thông báo chung theo HTTP. Số trong ngoặc là dòng phát sinh đại diện.

**adminCatalogRoutes.ts** · `INVALID_VOUCHER_VALUE` (37)<br>**adminCatalogShowtimeRepository.ts** · `MOVIE_NOT_FOUND` (18), `ROOM_CINEMA_MISMATCH` (23), `ROOM_NOT_FOUND` (22), `SHOWTIME_CONFLICT` (40)<br>**adminCatalogVoucherRepository.ts** · `VOUCHER_EXISTS` (45), `VOUCHER_NOT_FOUND` (54)<br>**adminCheckinRoutes.ts** · `BOOKING_NOT_FOUND` (32), `CHECKIN_EXPIRED` (36), `CHECKIN_TOO_EARLY` (35), `INVALID_QR` (24), `MANUAL_CHECKIN_ADMIN_ONLY` (18), `MANUAL_CHECKIN_REASON_REQUIRED` (29), `SERVER_MISCONFIGURED` (22), `TICKET_NOT_PAID` (33), `VALIDATION_ERROR` (27)<br>**adminPaymentRepository.ts** · `PAYMENT_ALERT_NOT_FOUND` (54)<br>**adminRouteShared.ts** · `INVALID_JSON` (55), `INVALID_SHOWTIME_DATE` (66), `INVALID_VOUCHER_DATES` (76)<br>**app.ts** · `INTERNAL_ERROR` (40), `NOT_FOUND` (37)<br>**auth.ts** · `INVALID_CREDENTIALS` (85)<br>**bookingPricing.ts** · `INVALID_COMBO` (52), `INVALID_STARS_AMOUNT` (79)<br>**bookingRepository.ts** · `SHOWTIME_NOT_FOUND` (24), `VOUCHER_ALREADY_USED` (73)<br>**bookingWriteRoutes.ts** · `BOOKING_NOT_PENDING` (94), `INVALID_SWEETBOX_PAIR` (31), `UNSUPPORTED_PAYMENT_METHOD` (71)<br>**catalog.ts** · `INVALID_QUERY` (31), `INVALID_TAB` (20), `QUERY_TOO_LONG` (15)<br>**content.ts** · `ARTICLE_NOT_FOUND` (22), `INVALID_CATEGORY` (17), `PROMOTION_NOT_FOUND` (12)<br>**health.ts** · `DB_UNAVAILABLE` (11)<br>**seatValidation.ts** · `INVALID_SEAT_CODE` (7)<br>**seats.ts** · `INVALID_SEAT` (72), `ORPHAN_SEAT` (82)<br>**voucherPricing.ts** · `INVALID_VOUCHER` (10), `VOUCHER_EXHAUSTED` (14), `VOUCHER_EXPIRED` (13), `VOUCHER_INACTIVE` (11), `VOUCHER_MIN_ORDER` (15), `VOUCHER_NOT_STARTED` (12)<br>**webhooks.ts** · `PAYLOAD_TOO_LARGE` (36).

**Storefront Round 3.** Đo bổ sung trên Worker local cổng 18787 với build dist và Playwright Chromium, giả lập tọa độ qua geo, chặn tài nguyên ngoài để kiểm fallback. Phiên bổ sung có 0 pageerror, 0 HTTP 5xx. Không dùng console của lượt chặn CDN để tính số E2E chuẩn.

| P2 | Kết quả và bằng chứng |
|---|---|
| 1 · Slug phim lạ | Đạt. `MovieDetailPage.tsx:34–50` và spec 01:179–182 xác nhận tiêu đề không tìm thấy và link quay lại. Đây là giao diện SPA, không khẳng định HTTP 404 cho HTML. |
| 2 · `/booking?code=INVALID` | Đạt. Toast thông báo mã không tồn tại hoặc không thuộc tài khoản rồi URL về `/booking`. `useBookingFlowSync.ts:85–90`, spec 01:184–187. |
| 3 · `/u22` | Đạt khi có coords. Tọa độ hai rạp trả đúng `/rap-gia-ve/galaxy-nguyen-du` và `/rap-gia-ve/galaxy-aeon-ha-dong`. `U22Page.tsx:22–33` chuyển sang ?nearest=1 nếu thiếu tọa độ, `CinemasPage.tsx:58–85` có thể chọn mục đầu khi chưa có vị trí. |
| 4 · `/binh-luan-phim?tab=blog` | Đạt. DOM select=blog và H1 BLOG ĐIỆN ẢNH, `ReviewsPage.tsx:17–44`, spec 01:141–143. |
| 5 · Premium Hall | Một phần. Đủ IMAX, Dolby Atmos, 4DX, IMAX Laser, nhưng `main img=0`. `PremiumHallPage.tsx:7–12,46–68` chỉ dùng gradient và badge. Bổ sung ảnh đúng phòng và mô tả thay thế. |
| 6 · Nhãn, địa chỉ, thương hiệu | Một phần. Footer có khoảng cách, `MovieDetailPage.tsx:105` dùng “lượt đánh giá”. 17/17 địa chỉ khác rỗng và có tọa độ (`0012:18–25`, `0013:23–25`, `cinemaRepository.ts:22`), chưa xác minh ngoài thực địa. `MemberTicketsTab.tsx:99–107`, `TicketDetailModal.tsx:96–97,132–134` có nhãn hủy và `format.ts:63–64` cho A1, A2, A10, B3. Còn fallback GALAXY CINEMA (`bookingRouteShared.ts:59`) và 1 banner active cũ hạng 11/12 (`0002:6064`, `banners.json:84`), ngoài 8 slide ở `HeroCarousel.tsx:10`. `0013:4–6` đã đưa số mô tả phim cũ về 0, `generate-seed.mjs:44` còn tạo lại. Sửa nguồn và thêm migration tiến. |

**Kiến trúc.** Trong 276 tệp mã, SQL, cấu hình và asset văn bản, `any` nguyên từ, `@ts-ignore`, `@ts-expect-error`, `transition-all`, `100vh` lần lượt là 0/0/0/0/0, AST AnyKeyword=0. Trên 298 tệp văn bản Git theo dõi là 2/1/1/8/6, phần tăng nằm trong tài liệu. “Galaxy Cinema” không phân biệt hoa thường có 41 lượt toàn repo trước báo cáo, 29 trong nhóm 276, bao gồm câu thay thế và seed lịch sử. 723 cạnh import/export/type/dynamic, 0 đảo chiều trong bốn tầng, 16 import chéo feature qua public index, 0 xuyên nội bộ. 210 đường dẫn tương đối trong src và 1 test sang backend (`format.test.ts:2`). `U22Page.tsx:22–33` và `AdminShowtimeForm.tsx:18–35` còn logic nghiệp vụ. TanStack Query và Zustand đã dùng riêng (`useBookingQueries.ts:13–19`, `bookingStore.ts:1–19`). 15 trang tải theo nhu cầu cho 17 khai báo route (`router.tsx:8–54`).

**Mã có thể bỏ.** Duyệt từ main, worker, Pages adapter, config và test cho 2 module không tới được, `adminRepository.ts:1–3` và `combosData.ts:5`. Compiler không tìm thấy chỗ dùng thực cho `loadShowtimePrices` (bookingRepository.ts:32), `findPaymentTransaction` (paymentRepository.ts:46), `CreateBookingInput` (bookingRouteShared.ts:24), `BookingQuerySelection` (bookingFlowTypes.ts:1), `ComboItem` (bookingStore.ts:10), `COMBO_CATALOG` (combosData.ts:5), `Movie` (movie.types.ts:16), `SHOWTIME_FORMATS` (showtimeApi.ts:10), `getYoutubeThumb` (youtube.ts:7), `useStarsHistory` (useAuthQueries.ts:34). Không tính onRequest của Pages. Kiểm người dùng ngoài repo trước khi bỏ GET stars-history và POST admin/movies, hiện không có luồng UI tương ứng (`authApi.ts:48–49`, `adminApi.ts:27–31`).

**Ảnh và trailer.** `MovieCard.tsx:17–21`, `HeroCarousel.tsx:37,61–69` có tỷ lệ khung và lazy trừ slide đầu. 0/24 portrait, 0/24 landscape, 0/12 banner active có URL kết thúc .webp, chưa kiểm MIME thực. Chặn CDN cho 5 ảnh fallback trong main ở trang David (`SafeImage.tsx:18–31`), 0 iframe YouTube trước khi mở trailer (`TrailerModal.tsx:10–18`).
### Nhóm C — Gộp vào các phase xây dựng Admin
| Mã và mức độ | Hiện trạng có thể tái sử dụng | Phần cần làm |
|---|---|---|
| **C1 · Cao** · Lịch sử và quản trị vòng đời | Schema 0001–0013 chưa có audit_logs hoặc webhook_logs. `0001:3–24,101–110,142–158` thiếu movies.is_featured, users.is_active/disabled_at, bookings.seat_snapshot và paid_at. `0001:44–64,79–99` đã có showtimes.status OPEN/CLOSED/CANCELLED, combos.is_active, banners và articles. `0005:3–18` đã lưu giao dịch SePay. | Áp dụng lộ trình mục 5. Ghi audit ngay khi bật thao tác nhạy cảm. Lưu snapshot trước khi giải phóng ghế, không suy diễn ghế đã mất. |
| **C2 · Cao** · Hợp đồng danh sách | `adminCatalogMovieRepository.ts:13`, `adminCatalogVoucherRepository.ts:14`, `adminPaymentRepository.ts:19–22` trả mảng không giới hạn. `adminStatsRepository.ts:27` chỉ lấy 10 đơn. `httpClient.ts:96–109` trả payload.data, bỏ meta. | Chuẩn danh sách mới trong data, giới hạn theo vai trò, phân trang ổn định, lọc và sort theo danh sách cho phép. Giữ tương thích endpoint hiện hữu. |
| **C3 · Vừa** · Admin hiện có | `src/features/admin/index.ts:1–4`, `api/adminApi.ts:19–76`, `api/adminApiTypes.ts:1–61` và `model/useAdminQueries.ts:14–73` cung cấp export, HTTP, kiểu, query và mutation. Sáu UI gồm AdminDashboardTab (14–84), AdminPaymentAlertsPanel (16–51), AdminCheckinTab (18–60), AdminCatalogTab (6–15), AdminShowtimeForm (14–35), AdminVoucherPanel (13–65). `AdminPage.tsx:12–22,37–74` có ba tab theo state. Backend `admin.ts:1–4` ghép bốn nhóm trong ma trận, dùng schema `adminRouteShared.ts:7–78`. | Tách layout và route. Thêm quản lý đơn, user, phòng, giá, combo và CMS. Kết nối tạo phim, bổ sung cập nhật, hủy suất có kiểm soát. Invalidate cả thống kê, chi tiết và lịch liên quan sau mutation. |
| **C4 · Vừa** · Modal và thông báo | `Modal.tsx:39–96,102–117` hỗ trợ children, khóa cuộn, bẫy và trả focus. `FeedbackDialogHost.tsx:34–69,90–102` có busy, ref chống nhấp đôi, một input text. `feedbackStore.ts:48–84` tối đa 3 toast, chỉ một dialog có thể bị thay. Header 40, drawer 50, modal 80, toast 90, progress 95 (`Header.tsx:50`, `MobileDrawer.tsx:55`, `ToastViewport.tsx:28`, `RouteProgressBar.tsx:53`). | Tái dùng confirm đơn. Form nhiều trường dùng Modal + form riêng, schema và lỗi từng trường. Xếp hàng, khóa theo ID khi đang lưu, portal chung và quy ước lớp cho sticky/drawer. Chưa có bảng Admin mới để xác nhận xung đột thực tế. |
## 5. Thiết kế nền móng Admin Production
**Chuỗi migration đề xuất** · Số thứ tự dự kiến, chưa tạo tệp. Kiểm tra orphan, quota, đơn trùng và lịch chồng trên bản sao được phép trước khi áp ràng buộc. Migrate bổ sung trước, chạy song song đọc/ghi tương thích, đối chiếu rồi mới chuyển hẳn. Khi sự cố, tắt tính năng mới và giữ dữ liệu để đối soát.

| Bước | Thiết kế và điều kiện chuyển bước |
|---|---|
| **0014 → 0015** · Giao dịch và đối soát | 0014 bổ sung bookings.paid_at UTC, paid_transaction_id duy nhất khi có, seat_snapshot phiên bản hóa gồm mã, loại, giá và mã nghiệp vụ chống lặp. Tách ghi nhận hoàn tiền theo giao dịch và số tiền. Chỉ điền dữ liệu cũ từ chứng từ chắc chắn. 0015 thêm webhook_logs(id, provider, event_id, transaction_id, received_at, outcome, attempt, request_id, error_code), lưu từng lần nhận đã lọc, liên kết payment_transactions. Không sao chép body thô. Đo lại A1–A2 và A4. |
| **0016 → 0017** · Quyền và danh mục | 0016 thêm audit_logs(id, actor_user_id, actor_role, action, target_type, target_id, before_json, after_json, ip, created_at, request_id). Ghi cùng thay đổi, chỉ nối thêm, lọc bí mật, giảm độ chi tiết IP, giới hạn lưu và quyền đọc. Index theo đối tượng + thời gian và actor + thời gian. 0017 thêm trạng thái user và featured, kiểm nhất quán disabled_at, thu hồi phiên khi khóa. Tái dùng OPEN, CLOSED, CANCELLED. Có vé đã bán phải xử lý nghĩa vụ với khách trước khi hủy. |
| **0018** · Hiệu năng | Đo trên phân bố gần thật với EXPLAIN và rows_read/rows_written trước, sau. Thử bookings(status,created_at DESC,id DESC), bookings(status,paid_at,showtime_id), stars_ledger(booking_id,type), seat_holds(expires_at), seat_holds(user_id). Không tạo đồng loạt. Giữ index khi lợi ích đọc bù được chi phí ghi. |

**Lộ trình phát hành**
1. **Sprint nền tảng** đóng nhóm A, sửa giới hạn 100 bind, khóa quyền trên server, kiểm thử hai thanh toán, hủy cạnh tranh, giao năm, lịch qua ngày và chạy lại 8 bất biến có dữ liệu. Bổ sung kiểm tra đơn chưa PAID không có EARN/REDEEM do thanh toán và giao dịch RECEIVED quá hạn.
2. **Phase 1 · Chỉ đọc và soát vé.** Đặt `/admin/*` ngang hàng MainLayout trong `src/app/router.tsx`. Dùng lazy AdminLayout + Outlet và lazy riêng `dashboard`, `orders`, `checkin`, `alerts`, `catalog`, `users`, `audit`. Chuyển host feedback lên lớp chung vì hiện nằm ở `MainLayout.tsx:11–18`. STAFF chỉ soát QR, đọc lịch, đơn rút gọn và cảnh báo đã lọc. ADMIN quản lý giá, hoàn tiền, quyền và audit. Máy chủ kiểm quyền từng hành động, mặc định từ chối.
3. **Phase 2 · Đơn và tài chính.** Đề xuất `page≥1`, `limit 1–50`, search theo mã/SĐT chuẩn hóa, sort có id phân xử, trả `data={items,page,limit,total}`. Chuyển sang cursor khi cần phân trang sâu. Chỉ mở ghi khi audit và đối soát đạt, phân biệt tiền thực thu, giá trị vé và hoàn tiền theo ngày VN.
4. **Phase 3 · Catalog, user và CMS.** Tách feature theo domain, public index, dùng alias, UI trình bày, model cho query/Zustand và api chuẩn hóa. Kiểm bundle khách không tải Admin, reload route con, khóa user không mất lịch sử, rollback tính năng và test phân quyền trước mỗi lần bật.
## 6. Xác nhận read-only và dọn sạch
- `git status --short` ban đầu trống. Kết quả cuối chỉ có `?? docs/qa-audit/PRE_ADMIN_PRODUCTION_AUDIT.md`. `git diff --exit-code` và `git diff --cached --exit-code` cùng exit 0. Không sửa mã sản phẩm, cấu hình, migration hoặc E2E. Build và Playwright có tái tạo đầu ra bị Git bỏ qua.
- `node e2e/helpers/cleanupD1.mjs` trên local trả `test_users=0, test_bookings=0, test_vouchers=0, test_showtimes=0, rate_limits=0`. Đã kiểm tra lại bằng truy vấn tổng hợp. Hai thư mục đo `.audit-d1-run` và `.audit-d1-temp` không còn. Đã đóng SQLite RAM, trình duyệt và Worker thử nghiệm. Không deploy, không đọc dữ liệu remote.
