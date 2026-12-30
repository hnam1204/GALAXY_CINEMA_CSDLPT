# MASTER PRODUCTION QA REPORT

**Dự án**  CINEMAVERSE / Galaxy Cinema  
**Phạm vi**  Kiểm toán local tại `http://localhost:5173` và `http://127.0.0.1:8788`  
**Thời điểm**  2026-12-30 15:02 +07:00  
**Chế độ**  Read-only với mã sản phẩm. Không deploy Cloudflare và không sửa `src/`, `functions/`, `migrations/`, `public/`, `index.html`.  
**Build được kiểm tra**  mã nguồn tại working tree hiện hành, Vite 6.4.6, Wrangler 4.177.0, Chromium Playwright 1.66.1.

## 1. Kết luận điều hành

**Verdict: DO NOT SHIP.** Không phát hiện P0 trong snapshot local, nhưng có các P1 chặn duyệt production. Hai rủi ro lớn nhất là thiếu CSRF cho mutation dùng session cookie và hoàn tiền không ghi bút toán `REFUND` để thu hồi Stars. UI còn có ảnh CDN bên ngoài bị lỗi trong E2E, CLS vượt xa ngưỡng web-vitals ở một số route, API public chưa có `Cache-Control`, D1 có full scan ở các truy vấn nóng và không có `public/_redirects`.

Phần runtime đạt được

- `npm run typecheck` thoát `0`.
- `npx tsc -p tsconfig.json --noEmit` thoát `0`.
- `npm test -- --run` đạt **26/26 tests** trong **6 files**.
- Playwright E2E đạt **4/6 passed**. Hai test fail có bằng chứng thật, xem mục 5.
- 112 lượt route × viewport trong harness audit trả HTTP `200`, không ghi nhận overflow ngang.
- Guest gọi các endpoint member, booking, seat và admin đại diện đều trả `401 UNAUTHORIZED`.
- Build sạch ra thư mục ngoài repo thoát `0`, không làm thay đổi `dist/` sản phẩm.
- Secret scan trong `dist/` không thấy `JWT_SECRET`, `SEPAY_WEBHOOK_SECRET` hoặc `.dev.vars`.

Giới hạn còn lại

- Không có tài khoản STAFF hoặc ADMIN cố định được cung cấp sau khi test fixture được dọn. Vì vậy ma trận MEMBER chéo STAFF/ADMIN và truy cập booking của user khác chưa được gọi live. Các kết luận này dựa trên guard source và test E2E tạm thời.
- Không chạy mutation nghiệp vụ production. Các E2E local hiện có tự tạo dữ liệu synthetic, sau đó đã được cleanup và xác minh.
- Không đo được tải 500–1000 user thật. Đánh giá scale contention dựa trên query plan, code path và latency local.

## 2. Bảng chấm điểm 9 trụ cột

| Trụ cột | Điểm | Trạng thái | Nhận định ngắn |
|---|---:|---|---|
| 1. RBAC, nghiệp vụ, edge cases | 6/10 | WARN | Guard source đúng ở phần lớn route và guest runtime đạt 401. Refund Stars bị thiếu, member/staff matrix chưa live đầy đủ. |
| 2. Hình ảnh, media, CLS | 4/10 | FAIL | E2E gặp ảnh CDN lỗi, ảnh hotlink nhiều, CLS đo được 0.4989 và 0.5702 ở các route chính. |
| 3. Performance, bundle, D1 | 5/10 | WARN | `/api/showtimes` trung bình 190.83 ms, có `SCAN`, dist hiện tại chứa nhiều chunk cũ. |
| 4. Modal, drawer, dropdown, thông báo | 6/10 | WARN | Dropdown và drawer chính đạt E2E. Modal thiếu initial focus, focus trap và restore focus. |
| 5. Cloudflare Pages, D1, scale | 4/10 | FAIL | API GET không có Cache-Control, TTL cleanup thiếu ba bảng ghi tăng trưởng, thiếu `_redirects`. |
| 6. Đa nền tảng, đa thiết bị | 7/10 | WARN | Không có overflow ở 7 viewport. Select 12–14 px, `100vh` và parse date không chuẩn ISO còn rủi ro Safari. |
| 7. Animation, micro-interactions | 5/10 | WARN | Có 14 `transition-all` và không có `prefers-reduced-motion`. |
| 8. Crypto, encoding, web security | 6/10 | WARN | PBKDF2, random, HMAC và cookie tốt. CSRF thiếu, rate-limit IP có thể spoof qua `X-Forwarded-For`, CSP còn rộng. |
| 9. Modular architecture | 6/10 | WARN | Không có circular dependency, route lazy đầy đủ. Có import xuyên feature và một test file vượt giới hạn dòng. |

## 3. Bảng chỉ số thực đo

### 3.1 API latency

Năm request tuần tự cho mỗi endpoint, chạy trên `127.0.0.1:8788`, không dùng cookie. Đơn vị là ms. `hold` và `bookings` được đo ở guard unauthenticated nên status là 401, chưa phải đường thành công sau đăng nhập.

| Endpoint | Status | Min | Avg | Max |
|---|---:|---:|---:|---:|
| `GET /api/movies` | 200 | 13.26 | 17.27 | 30.94 |
| `GET /api/movies?q=jum` | 200 | 12.98 | 14.41 | 15.23 |
| `GET /api/cinemas` | 200 | 11.54 | 13.07 | 14.45 |
| `GET /api/showtimes` | 200 | 138.48 | 190.83 | 268.90 |
| `GET /api/showtimes/st-e171c872/seats` | 200 | 12.50 | 13.65 | 15.75 |
| `POST /api/showtimes/st-e171c872/seats/hold` | 401 | 9.60 | 13.50 | 22.68 |
| `POST /api/bookings` | 401 | 9.48 | 10.04 | 11.06 |

Header runtime của các public GET chỉ có `Content-Type: application/json` và `Content-Length`. Không có `Cache-Control`, `ETag`, CSP, HSTS hoặc X-Frame-Options trên API response.

### 3.2 Frontend timing

Đo bằng Playwright Chromium ở `1920×1080` trên local dev server. TTFB, FCP, LCP, DOMContentLoaded và Load lấy từ `PerformanceNavigationTiming` cùng paint/LCP observer. CLS được đo ở run settle 4 giây riêng để bắt layout shift do dữ liệu và ảnh đến muộn.

| Route | TTFB | FCP | LCP | CLS |
|---|---:|---:|---:|---:|
| `/` | 2.0 | 1276 | 1276 | 0.4989 |
| `/dat-ve/david` | 10.5 | 160 | 560 | 0.0600 |
| `/booking` | 2.7 | 152 | 440 | 0.2000 |
| `/rap-gia-ve/galaxy-aeon-ha-dong` | 1.8 | 164 | 544 | 0.5702 |

CLS source nổi bật là footer bị remove sau khi render và khối nội dung đổi vị trí từ khoảng `y=115` sang `y=403`. Ngưỡng tham chiếu CLS tốt là dưới `0.1`.

### 3.3 Bundle

Build sạch bằng `npx vite build --outDir C:\Users\HAI NAM\audit-dist-20261230` đạt exit `0`, tạo 33 files. `dist/assets/` hiện có 293 files, raw `7,203,832` bytes và gzip level 9 `2,280,851` bytes. Chunk lớn nhất hiện tại là `index-BRjrilos.js` với `314,195` raw và `97,883` gzip. Build sạch chỉ có 29 asset files, raw `718,426` bytes và gzip `225,466` bytes. Phần chênh lệch đến từ 283 JavaScript files cũ còn nằm trong `dist/assets`, trong khi `dist/index.html` chỉ tham chiếu một entry và ba vendor chunks.

Router dùng `React.lazy` cho tất cả page component tại `src/app/router.tsx:8-22`. Build sạch giữ `AdminPage` và `BookingPage` ở route chunks, không modulepreload các page này từ `index.html`.

### 3.4 D1 EXPLAIN QUERY PLAN

Các kết quả dưới đây chạy bằng `npx wrangler d1 execute galaxy-cinema-db --local --command "EXPLAIN QUERY PLAN ..." --json`.

| Query đại diện | Kết quả thực đo |
|---|---|
| `SELECT ... FROM movies WHERE status='showing' ORDER BY start_date DESC, name` | `SEARCH movies USING INDEX idx_movies_status (status=?)`; `USE TEMP B-TREE FOR ORDER BY`. |
| `SELECT ... FROM movies ORDER BY CASE WHEN status='showing' THEN 0 ELSE 1 END, start_date DESC, name` | `SCAN movies`; `USE TEMP B-TREE FOR ORDER BY`. Đây là đường search trong `movieRepository.ts:86-103`. |
| Query showtimes có correlated count booking seats, lọc `s.status='OPEN' AND s.show_date='2026-12-30'` | `SCAN s USING INDEX idx_showtimes_lookup`; joins dùng PK; subquery dùng `idx_booking_seats_showtime`; `USE TEMP B-TREE FOR LAST 2 TERMS OF ORDER BY`. |
| `SELECT bs.seat_code ... WHERE bs.showtime_id=? AND ... booking status` | `SEARCH bs USING INDEX idx_booking_seats_showtime`; booking dùng PK. |
| `SELECT seat_code, hold_token ... FROM seat_holds WHERE showtime_id=? AND expires_at>datetime('now')` | `SEARCH seat_holds USING INDEX idx_seat_holds_showtime_exp`. |
| `SELECT id FROM bookings WHERE user_id=? AND upper(voucher_code)=upper(?) AND status IN (...)` | `SEARCH bookings USING INDEX idx_bookings_user (user_id=?)`. Hàm `upper` vẫn khiến phần voucher không dùng index riêng. |
| `SELECT SUM(delta) FROM stars_ledger WHERE user_id=? AND (expires_at IS NULL OR expires_at>...)` | `SCAN stars_ledger`. |
| `getAvailableStarsBalance` gồm stars subquery và pending bookings subquery | stars subquery `SCAN stars_ledger`; bookings subquery dùng `idx_bookings_user`. |
| Admin KPI `SELECT SUM(CASE...) FROM bookings` | `SCAN bookings`. |
| Admin recent bookings `ORDER BY b.created_at DESC LIMIT 10` | `SCAN b`; joins dùng PK; `USE TEMP B-TREE FOR ORDER BY`. |
| Payment alerts lọc status/resolved rồi order created | dùng `idx_payment_transactions_status`; `USE TEMP B-TREE FOR ORDER BY`. |

Index đề xuất trước khi scale là `stars_ledger(user_id, expires_at)`, `bookings(status, expires_at)`, `bookings(user_id, status, expires_at)`, `booking_seats(booking_id)`, `booking_combos(booking_id)`, `bookings(created_at DESC)` và composite showtimes phục vụ `status, show_date` cùng thứ tự lọc thực tế. Cần benchmark lại từng index bằng EXPLAIN sau khi tạo, không thêm mù.

### 3.5 Overflow và media matrix

| Viewport | Route × viewport đã chạy | Overflow `scrollWidth - innerWidth` |
|---|---:|---:|
| 1920×1080 | 16 | 0 |
| 1440×900 | 16 | 0 |
| 1280×800 | 16 | 0 |
| 1024×768 | 16 | 0 |
| 768×1024 touch | 16 | 0 |
| 390×844 touch | 16 | 0 |
| 360×800 touch | 16 | 0 |

Home có 46 thẻ `img`. Run 1440×900 sau 3.5 giây còn 6 ảnh `complete=false` hoặc `naturalWidth=0`, đều là CDN bên ngoài. E2E test `e2e/01-public-and-navigation.spec.ts:34-39` fail với 19 URL ảnh visible từ `cdn.galaxycine.vn`. Các URL đại diện là `david-500_1797220020437.jpg`, `muong-thu-banh-quy-50_1797393231466.jpg`, `jumanji-500_1796033628236.jpg`, `angrybirds3-500_1792133847605.jpg` và `lich-chieu-jff2026--4_1796809542675.jpg`.

`public/logo-cinemaverse.png` có 164,092 bytes, khoảng 160.2 KiB, natural size 640×242. `public/favicon.png` có 11,096 bytes, khoảng 10.8 KiB. Computed style của ảnh trên các route là `aspect-ratio:auto`, chưa có ratio ổn định ở cấp `img`. Home có 1 ảnh eager, premium hall có 3 ảnh eager, các route còn lại không ghi nhận eager image trong harness.

## 4. Ma trận quyền và nghiệp vụ

### 4.1 RBAC

| Tác nhân và request | Kết quả |
|---|---|
| Guest → `/api/member/tickets`, `/api/member/profile` | Live 401 |
| Guest → `POST /api/bookings` | Live 401 |
| Guest → `POST` và `DELETE /api/showtimes/:id/seats/hold` | Live 401 |
| Guest → `/api/admin/stats`, `POST /api/admin/checkin`, `POST /api/admin/movies` | Live 401 |
| Guest → `POST /api/admin/payment-alerts/:id/resolve` | Live 401 |
| ADMIN → catalog CRUD | Guard `requireAuth` + `requireRole(['ADMIN'])` tại `adminCatalogRoutes.ts:24-44` |
| ADMIN/STAFF → stats, payment alerts, QR check-in | Guards tại `adminDashboardRoutes.ts:8`, `adminPaymentRoutes.ts:9`, `adminCheckinRoutes.ts:11` |
| STAFF → manual check-in bằng `bookingCode` | Bị 403 tại `adminCheckinRoutes.ts:16-19` |
| STAFF → resolve payment alert | Bị 403 bởi guard ADMIN-only tại `adminPaymentRoutes.ts:12` |
| MEMBER → booking của user khác | Bị 403 bởi `assertBookingAccess` tại `bookingRouteShared.ts:46-49` |
| ADMIN/STAFF → booking bất kỳ | Được phép theo cùng hàm access. Đây là thiết kế hiện hành, cần product owner xác nhận phạm vi STAFF. |

### 4.2 Edge cases

- Refund `PAID` không ghi `stars_ledger` loại `REFUND`. `adminPaymentRepository.ts:49-60` chỉ update booking thành `REFUNDED` và delete booking seats. Vì vậy Stars đã EARN vẫn còn trong balance. Đây là lỗi P1.
- Annual spend hiện chỉ cộng booking `PAID` tại `userStarsRepository.ts:26-35`, do đó booking `REFUNDED` được loại khỏi annual spend. Phần này đúng với yêu cầu, nhưng không bù được lỗi balance Stars.
- Ghế được giới hạn `1..8` tại `bookingRouteShared.ts:10-13`, nên 0 và 9 bị reject. Combo quantity được giới hạn `1..10` tại `bookingRouteShared.ts:5-8`, nên âm và >20 bị reject. Stars được giới hạn `20..100` tại `bookingRouteShared.ts:15` và `bookingPricing.ts:68-87`, nên 19 và 101 bị reject. Minimum payable `10.000đ` nằm tại `bookingPricing.ts:18` và được áp dụng trong `bookingPricing.ts:57-104`.
- `time.ts` chuyển showtime Việt Nam về UTC bằng offset +7, có unit test cắt mốc 15 phút tại `functions/api/lib/__tests__/time.test.ts`. `loyaltyPolicy.ts` tạo biên năm UTC `17:00` ngày 31/12 năm trước đến `16:59:59` ngày 31/12 năm hiện tại, có test tại `loyaltyPolicy.test.ts`. Các mốc qua 00:00 và 31/12 đã được kiểm tra unit, chưa chạy thành request live.
- Session expiry giữa Step 2/3/4 và logout ở tab khác chưa có fixture live riêng. E2E flow checkout/cancel và auth đạt các test tương ứng, nhưng không chứng minh tình huống session bị thu hồi giữa từng step.

## 5. Kết quả Playwright và UI behavior

`npx playwright test --project=chromium` chạy 6 test. Kết quả là 4 pass và 2 fail.

- **FAIL** `e2e/01-public-and-navigation.spec.ts:39` vì 19 visible image URL từ CDN có `naturalWidth=0` trong thời gian chờ của test.
- **FAIL** `e2e/02-guest-quickbooking-and-seat-rules.spec.ts:45` vì test cố click ghế I1 đang disabled và hết timeout 60 giây. Đây là failure của fixture/state tại thời điểm chạy, chưa đủ bằng chứng để quy kết lỗi production.
- **PASS** test 03 checkout recovery/cancel.
- **PASS** test 04 webhook và member.
- **PASS** test 05 admin RBAC, dashboard, voucher, webhook và check-in.
- **PASS** test 06 tablet/mobile responsive, drawer scroll-lock và accordion.

Overlay evidence

- z-index hiện quan sát được Header 40, dropdown/MobileDrawer/Modal 50, HeaderSearch 60 và RouteProgressBar 70.
- `MobileDrawer.tsx:39-47` lưu và phục hồi `body.style.overflow`, xử lý Escape.
- `Modal.tsx:16-28` khóa scroll và reset về chuỗi rỗng, nên có thể phá trạng thái scroll trước đó khi overlay lồng nhau.
- `Modal.tsx:32-66` có `role=dialog`, `aria-modal`, Escape và outside click. Chưa có initial focus, focus trap hoặc restore focus. Đây là P2 accessibility.

## 6. Security, encoding và hạ tầng

Điểm tốt đã xác minh

- `functions/api/lib/crypto.ts:1-74` dùng PBKDF2 SHA-256 với 100,000 iterations và salt random 16 bytes.
- Session ID, booking code và token dùng `crypto.getRandomValues` hoặc `crypto.randomUUID`. Không phát hiện `Math.random()` trong `src/` hoặc `functions/`.
- QR HMAC và webhook signature dùng Web Crypto verify/so sánh constant-time tại `qrSigner.ts:35-41` và `webhooks.ts:7-13`.
- Cookie session tại `cookie.ts:19-35` có HttpOnly, SameSite=Lax và Secure tự bật khi request HTTPS.
- `MovieDetailPage.tsx:127-130` dùng `dangerouslySetInnerHTML` nhưng qua `sanitizeHtml.ts:3-7` với DOMPurify và cấm script/style/iframe/object/embed.
- Không phát hiện SQL user-input interpolation, `eval`, `new Function`, stack trace trả ra API, `@ts-ignore`, `@ts-expect-error` hoặc literal `any` trong source scan.

Khoảng trống bảo mật

- Không có `Origin`, `Referer`, `Sec-Fetch-Site` hoặc synchronizer token check trong `functions/`. Tất cả POST/PATCH/DELETE dùng session cookie đang dựa chủ yếu vào SameSite=Lax. Các route chịu ảnh hưởng gồm auth logout, member profile, seat hold/release, booking create/cancel và admin mutations. Đây là P1.
- `rateLimit.ts:34-39` dùng `X-Forwarded-For` nếu không có `CF-Connecting-IP`. Header do client gửi có thể tạo bucket giả ở local hoặc proxy cấu hình sai.
- `catalog.ts:14-16` nhận `q` không có max length, còn query showtimes chỉ safe-parse string tùy chọn. `adminRouteShared.ts:10-48` có reason, description và note thiếu giới hạn độ dài. Đây là rủi ro request amplification và storage/DoS P2.
- `adminCheckinRoutes.ts:38` đưa status booking vào message người dùng. Message vẫn bằng tiếng Việt và không lộ stack, nhưng nên chuẩn hóa thành thông báo nghiệp vụ chung.
- `public/_headers:2-13` có X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS và CSP. CSP dùng `img-src https:` toàn cục và `style-src 'unsafe-inline'`, nên bề mặt tin cậy rộng hơn cần thiết. Header này không được gắn vào API response ở local.

## 7. Scale, cleanup và Cloudflare Pages

- Không thấy `Map` hoặc `Set` mutable ở module scope trong `functions/`. Worker path không lưu state request giữa invocation.
- `seatHoldCleanupRepository.ts:1-12` chỉ dọn seat holds và pending bookings hết hạn, được gọi từ các route booking/seat. Không có cleanup TTL hoặc cron cho `sessions`, `auth_rate_limits` và `payment_transactions`. Đây là P1 về tăng trưởng dữ liệu.
- `response.ts:38-46` không đặt Cache-Control cho API. Sáu public GET catalog vì vậy đập trực tiếp vào D1 trong local. Đây là P1 scale/read offloading.
- Không có `public/_redirects`. `Test-Path public/_redirects` và `Test-Path dist/_redirects` đều false. `wrangler.jsonc` có SPA `not_found_handling`, nhưng Cloudflare Pages direct reload vẫn cần file redirect theo quy tắc repo. Đây là P1 deploy readiness.
- `db.batch()` được dùng cho cleanup và refund path. Chưa có load test concurrency 500–1000 user, nên contention D1 và giới hạn batch chưa được định lượng. Cần synthetic load test riêng trước khi mở bán lớn.

## 8. Modular architecture và compatibility

- Import graph DFS trên `src/` không phát hiện circular dependency.
- Mọi page route hiện dùng `React.lazy` ở `src/app/router.tsx:8-22`.
- Vi phạm hướng import một chiều gồm `src/pages/BookingPage.tsx:5` import trực tiếp `@/features/booking-flow/model/useBookingFlowController`, `src/features/booking-flow/ui/Step4MemberPanel.tsx:3` import type nội bộ từ auth và `src/features/booking-flow/model/useBookingFlowActions.ts:3` import cùng auth nội bộ. Theo AGENTS, nên đi qua feature index hoặc hạ type dùng chung xuống `shared/`.
- Không có `src/*.tsx` vượt 150 dòng. Chỉ `functions/api/lib/__tests__/bookingPricing.test.ts` vượt giới hạn `.ts<=120`, ở 178 dòng.
- `src/shared/lib/format.ts:7` dùng `new Date(dateStr)` trực tiếp. Chuỗi DB dạng `YYYY-MM-DD HH:mm:ss` không phải ISO đầy đủ và có thể parse khác trên Safari/Firefox.
- `HeaderMegaMenu.tsx:88` và `HeaderCinemaMegaMenu.tsx:35,44,68` dùng `100vh` thay vì `100dvh`.
- Select trên mobile ghi nhận font 14 px ở quick booking và cinema selector, cùng 12 px ở reviews. Đây là rủi ro auto-zoom iOS.
- Static scan có 14 `transition-all` tại header/search/member reward, một số áp dụng cho width hoặc layout. `src/shared/styles/index.css:24-51` có keyframes nhưng không có `@media (prefers-reduced-motion: reduce)`.

## 9. Danh sách lỗi theo mức độ

### P0 CRITICAL

Không phát hiện trong snapshot local.

### P1 HIGH

1. **[Trụ cột #8] SEC-CSRF-001 — Thiếu CSRF defense cho mutation dùng session cookie**  
   Bằng chứng thật là không có `Origin`, `Referer`, `Sec-Fetch-Site` hoặc CSRF token check trong `functions/`, trong khi `auth.ts:17-24` xác thực chỉ bằng cookie. Tác động là website bên thứ ba có thể cố phát request state-changing trong phiên người dùng. Khắc phục bằng synchronizer token hoặc signed double-submit bound to session, kèm Origin/Fetch Metadata fallback.

2. **[Trụ cột #1] LOY-REFUND-001 — Refund không thu hồi Stars đã EARN**  
   `adminPaymentRepository.ts:49-60` chỉ update `bookings.status='REFUNDED'` và delete seats. Không insert `stars_ledger(type='REFUND', delta âm)`. Tác động là balance Stars bị thổi phồng sau refund. Khắc phục trong cùng transaction với idempotency key gắn booking và chỉ trừ phần Stars đã EARN.

3. **[Trụ cột #2] IMG-CDN-001 — Ảnh visible phụ thuộc CDN ngoài và fail trong E2E**  
   `e2e/01-public-and-navigation.spec.ts:34-39` fail với 19 URL `cdn.galaxycine.vn`, `naturalWidth=0`. Tác động là poster/banner trắng hoặc layout shift khi CDN chậm. Khắc phục bằng asset proxy/hosting có kiểm soát, fallback ảnh nội bộ và retry/timeout observability.

4. **[Trụ cột #2] CLS-001 — CLS vượt ngưỡng production**  
   Đo được `/` `0.4989` và `/rap-gia-ve/:slug` `0.5702`, do footer/content shift và ảnh đến muộn. Khắc phục bằng intrinsic dimensions, `aspect-ratio`, reserved slots cho footer/data, không remove layout node sau hydrate.

5. **[Trụ cột #5] CACHE-001 — Public API GET không có Edge caching**  
   `response.ts:38-46` gọi `context.json` không có Cache-Control. Curl local cho `/api/movies`, `/cinemas`, `/banners`, `/promotions`, `/articles`, `/combos` đều không có header này. Khắc phục bằng policy cache ngắn theo endpoint, stale-while-revalidate phù hợp và invalidation khi admin sửa catalog.

6. **[Trụ cột #5] TTL-001 — Ba bảng tăng trưởng không có cleanup**  
   Chỉ thấy cleanup tại `seatHoldCleanupRepository.ts:1-12`. `sessions`, `auth_rate_limits`, `payment_transactions` không có TTL job. Khắc phục bằng scheduled cleanup hoặc bounded write path với index expiry và retention policy.

7. **[Trụ cột #5/#9] PAGES-REDIRECT-001 — Thiếu `public/_redirects`**  
   File bắt buộc `/* /index.html 200` không tồn tại. Tác động là direct reload route có thể 404 trên Pages tùy cấu hình. Khắc phục bằng file `_redirects` và kiểm tra deploy preview.

8. **[Trụ cột #3] D1-SCAN-001 — Query nóng có full scan**  
   `EXPLAIN QUERY PLAN` cho stars balance trả `SCAN stars_ledger`, admin KPI trả `SCAN bookings`, search movie trả `SCAN movies` và showtimes dùng `SCAN s USING INDEX idx_showtimes_lookup`. Khắc phục bằng index được nêu ở mục 3.4, sau đó benchmark lại.

### P2 MEDIUM

1. **[Trụ cột #4] MODAL-FOCUS-001**  `Modal.tsx:16-66` thiếu initial focus, focus trap, restore focus và không phục hồi prior body overflow.
2. **[Trụ cột #8] RATE-IP-001**  `rateLimit.ts:34-39` tin `X-Forwarded-For` do client gửi khi thiếu CF header.
3. **[Trụ cột #8] INPUT-LIMIT-001**  `catalog.ts:14-16` và `adminRouteShared.ts:10-48` thiếu max length cho q, reason, description và note.
4. **[Trụ cột #6] SAFARI-DATE-001**  `src/shared/lib/format.ts:7` parse date không ISO bằng `new Date(dateStr)`.
5. **[Trụ cột #6] IOS-FONT-001**  Select 12–14 px ở mobile có thể auto-zoom iOS.
6. **[Trụ cột #6] VIEWPORT-001**  `100vh` tại HeaderMegaMenu và HeaderCinemaMegaMenu có thể sai trên Safari mobile.
7. **[Trụ cột #7] MOTION-001**  Có 14 `transition-all`, keyframes không có reduced-motion branch.
8. **[Trụ cột #9] IMPORT-BOUNDARY-001**  Booking flow import trực tiếp file nội bộ auth, trái hướng import trong AGENTS.
9. **[Trụ cột #3] DIST-STALE-001**  `dist/assets` có 283 JavaScript files không còn được index hiện tại tham chiếu, làm artifact raw tăng từ 718 KB ở build sạch lên 7.20 MB.
10. **[Trụ cột #4] ERROR-UX-001**  `adminCheckinRoutes.ts:38` lộ trạng thái booking trong message. Nên map về thông báo nghiệp vụ ổn định.

### P3 LOW

1. **[Trụ cột #2] MEDIA-SIZE-001**  Logo 160.2 KiB và favicon 10.8 KiB có thể nén hoặc tạo biến thể kích thước phù hợp.
2. **[Trụ cột #9] TEST-LINES-001**  `functions/api/lib/__tests__/bookingPricing.test.ts` dài 178 dòng, vượt giới hạn 120 dòng của repo.
3. **[Trụ cột #8] CSP-SCOPE-001**  `public/_headers:7` dùng `img-src https:` và `style-src 'unsafe-inline'`, nên thu hẹp allowlist sau khi chốt nguồn media.

## 10. Lộ trình hardening trước deploy

### Pha 0, chặn phát hành

1. Bổ sung CSRF cho toàn bộ POST/PATCH/DELETE cookie-authenticated.
2. Sửa refund transaction để ghi `REFUND` ledger idempotent và kiểm thử annual spend cùng balance.
3. Loại bỏ hotlink bắt buộc cho poster/banner, thêm fallback và reserved image dimensions.
4. Tạo `public/_redirects` với `/* /index.html 200`.

### Pha 1, scale và dữ liệu

1. Thêm Cache-Control theo nhóm public GET và kiểm tra invalidation.
2. Thêm scheduled TTL cleanup cho sessions, auth rate limits, payment transactions.
3. Tạo các index D1 theo query plan, chạy lại EXPLAIN và latency benchmark.
4. Chạy synthetic concurrency test với dữ liệu cô lập, theo dõi lock, batch failure và p95/p99.

### Pha 2, UI quality

1. Sửa modal focus lifecycle và giữ nguyên body overflow trước overlay.
2. Thêm `aspect-ratio`, width/height hoặc layout reservation cho toàn bộ poster/banner.
3. Thay `100vh` bằng `100dvh` ở drawer/menu, tăng form controls mobile lên tối thiểu 16 px.
4. Thêm `prefers-reduced-motion` và thay `transition-all` bằng thuộc tính cụ thể.

### Pha 3, architecture và release hygiene

1. Chuẩn hóa import qua feature index hoặc đưa shared auth types xuống `shared`.
2. Dùng parser date có format rõ ràng cho `YYYY-MM-DD HH:mm:ss`.
3. Dọn artifact cũ trong quy trình build và xác nhận `dist` chỉ chứa file được index tham chiếu.
4. Bổ sung E2E cho member cross-user, STAFF manual check-in 403, admin refund Stars, session revoke giữa Step 2/3/4 và mốc UTC+7 qua năm mới.

## 11. Cleanup và bằng chứng cuối

E2E local có tạo dữ liệu synthetic theo thiết kế test. Sau khi mọi test dừng, chạy `node e2e/helpers/cleanupD1.mjs` và xóa thêm rate-limit fixture `register:10.0.0.%`. Truy vấn xác minh cuối trả

- `e2e_users = 0`
- `e2e_bookings = 0`
- `e2e_vouchers = 0`
- `e2e_showtimes = 0`
- `e2e_sessions = 0`
- `remaining_test_rate_limits = 0`

Không có deploy Cloudflare và không có thay đổi source sản phẩm trong đợt audit này.
