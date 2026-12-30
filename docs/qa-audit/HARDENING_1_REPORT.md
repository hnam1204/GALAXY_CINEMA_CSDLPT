# Hardening 1 — Local Verification Report

**Dự án**  CINEMAVERSE / Galaxy Cinema  
**Phạm vi**  Cloudflare Pages Functions + Hono + D1 local  
**Chế độ**  Chỉ chạy localhost, không deploy Cloudflare  
**Báo cáo nguồn**  `MASTER_PRODUCTION_QA_REPORT.md`, `REDTEAM_CHAOS_STRESS_REPORT.md`

## 1. Thay đổi đã thực hiện

### CSRF và rate limit

- Thêm `functions/api/middleware/csrf.ts`, gắn middleware toàn cục trong `functions/api/app.ts`.
- Chặn `Sec-Fetch-Site: cross-site` và Origin/Referer khác origin hợp lệ. Webhook SePay được loại trừ.
- Chỉ tin `CF-Connecting-IP` khi có `CF-Ray` trên host không phải local. Local và proxy không tin cậy dùng bucket `local-client`.
- Login và forgot-password dùng dual bucket theo IP và email chuẩn hóa, mỗi bucket `10` lần trong `15` phút.
- Xóa rate-limit hết hạn trong mỗi lần kiểm tra và reset cả bucket IP lẫn tài khoản khi login đúng.

### Webhook và giới hạn input

- SePay reject body trên `32,768` bytes với `413 PAYLOAD_TOO_LARGE`.
- `transferAmount` phải finite, positive và không vượt `500,000,000`.
- Giới hạn `content`, `referenceCode`, `gateway`, `accountNumber`, movie search, check-in reason, movie description và payment note.
- Thông báo check-in không còn nối trạng thái booking thô vào message.

### Stars refund và quote

- Refund `PAID` chạy trong cùng `db.batch()` với cập nhật payment, đổi trạng thái `REFUNDED` và xóa ghế.
- Ghi một ledger `REFUND` âm với `idempotency_key = refund:<bookingId>` bằng `INSERT OR IGNORE`.
- Quote và seat hold dùng chung helper kiểm tra tọa độ ghế thật. `Z99` bị reject `INVALID_SEAT_CODE`.

### D1, TTL và cache

- Thêm `migrations/0009_performance_indexes.sql` với 9 index cho Stars, bookings, booking children, showtimes, sessions và rate limits.
- Dọn session hết hạn trong `createSession` và rate-limit hết hạn trong `enforceAuthRateLimit`.
- Thêm `okCached`. Response mặc định và lỗi dùng `Cache-Control: no-store`.
- Catalog và content dùng `public, max-age=60, stale-while-revalidate=300`, search dùng `30/60`, showtimes dùng `15/30`.
- Rewrite sold-seat count của showtimes thành CTE aggregate dùng một lần.

## 2. Kết quả kiểm chứng bảo mật và nghiệp vụ

| Kiểm tra | Kết quả thực đo | Trạng thái |
|---|---|---|
| Profile với session cookie + `Origin: https://evil-attacker.com` | `403 CSRF_FORBIDDEN` | PASS |
| 12 login sai, đổi 12 `CF-Connecting-IP` | `10×401`, sau đó `2×429 RATE_LIMITED` | PASS |
| SePay `transferAmount: -50000` | `400 VALIDATION_ERROR` | PASS |
| SePay body khoảng 60 KB | `413 PAYLOAD_TOO_LARGE` | PASS |
| Quote với `seats: ["Z99"]` | `400 INVALID_SEAT_CODE` | PASS |
| Movie search dài 101 ký tự | `400 QUERY_TOO_LONG` | PASS |
| Refund fixture `PAID` có 7 Stars EARN | Resolve `200`, lần gọi lại `404`, booking `REFUNDED`, `booking_seats=0`, `REFUND rows=1`, `delta=-7` | PASS |
| `curl -I /api/movies` | `Cache-Control: public, max-age=60, stale-while-revalidate=300` | PASS |
| `curl -I /api/cinemas` | `Cache-Control: public, max-age=60, stale-while-revalidate=300` | PASS |
| `curl -I /api/auth/me` | `401` và `Cache-Control: no-store` | PASS |

## 3. Migration, query plan và latency

- `npm run db:migrate:local` exit `0`. Local DB đã có migration `0009_performance_indexes.sql`.
- Clean-slate DB riêng áp dụng tuần tự `0001` đến `0009` với exit `0` cho tất cả bước.
- Clean-slate verification có `9` migration rows, `24` movies và `6307` showtimes. File config và SQLite tạm đã xóa.

Query plan sau migration

- Stars balance dùng `SEARCH stars_ledger USING INDEX idx_stars_ledger_user_exp`.
- KPI bookings dùng `SCAN bookings USING COVERING INDEX idx_bookings_status_exp`.
- Recent bookings dùng `SCAN bookings USING INDEX idx_bookings_created_at`.
- Showtimes dùng `SEARCH s USING INDEX idx_showtimes_status_date_time`, không còn `SCAN showtimes`.

Latency end-to-end qua `127.0.0.1:8788`

| Request | 5 mẫu ms | Min | Avg | Max |
|---|---|---:|---:|---:|
| `/api/showtimes` không filter | `282.64, 163.50, 151.35, 153.02, 138.71` | 138.71 | 177.84 | 282.64 |
| `/api/showtimes?movieSlug=avengers-doomsday&date=2026-12-30` | `76.59, 28.17, 33.40, 17.59, 15.63` | 15.63 | 34.28 | 76.59 |

Request không filter trả khoảng `2,059,570` bytes, nên end-to-end average vẫn vượt mục tiêu `50–80 ms` dù query plan đã dùng index. Request có filter đạt mục tiêu. Pagination hoặc response shaping cho endpoint không filter vẫn cần một đợt riêng nếu muốn hạ chi phí truyền toàn bộ 6,307 suất chiếu.

## 4. Quality gates

- `npm run typecheck` exit `0`.
- `npm test` exit `0`, `7` test files và `26/26` tests pass.
- `npm run build` exit `0`.
- `git diff --check` exit `0`.
- Không còn `.tsx` trên `150` dòng hoặc `.ts` trên `120` dòng trong `src/` và `functions/`. Test `bookingPricing` đã tách thành fixture, seat/Stars và promotions.

## 5. Cleanup và quyết định

Verification cuối trên D1 local

- Synthetic users `0`
- Synthetic bookings `0`
- Synthetic booking seats `0`
- Synthetic holds `0`
- Synthetic payment transactions `0`
- Synthetic vouchers `0`
- Synthetic showtimes `0`
- `auth_rate_limits` `0`

Không deploy Cloudflare và không sửa remote D1.

**Hardening 1 targeted checks: PASS with one documented unfiltered-showtimes latency caveat.**  
**Production gate tổng thể: NO-GO.** Các tồn đọng từ hai báo cáo nguồn như CDN asset failure/CLS, thiếu `public/_redirects`, và các vấn đề UI/kiến trúc chưa thuộc đợt này vẫn cần xử lý trước release. Schema hiện tại không có cột `stars_ledger.description`, nên ledger refund dùng các cột tồn tại và không thêm migration ngoài phạm vi index của đợt này.
