# REDTEAM CHAOS STRESS REPORT

**Dự án**  CINEMAVERSE / Galaxy Cinema  
**Phạm vi**  Localhost `http://localhost:5173` và `http://127.0.0.1:8788`  
**Thời điểm**  2026-12-30 15:00–16:00 +07:00  
**Chế độ**  Không sửa `src/`, `functions/`, `migrations/`, `public/`, `index.html`. Không deploy Cloudflare.  
**Báo cáo liên quan**  `docs/qa-audit/MASTER_PRODUCTION_QA_REPORT.md`

## 1. Quyết định production

# NO-GO

Race condition chính của seat hold, voucher, webhook/cancel, QR check-in và Stars không tạo ra trạng thái sai trong các fixture đã chạy. Production vẫn chưa được duyệt vì đã tái hiện được các lỗi P1 sau

- Header `CF-Connecting-IP` do client tự gửi có thể tạo bucket rate-limit mới, 12 login thất bại với 12 IP giả đều không nhận `429`.
- `PATCH /api/member/profile` với `Origin: https://evil-attacker.com` vẫn trả `200`, xác nhận thiếu CSRF defense.
- Webhook nhận `transferAmount: -50000` và body khoảng 600 KB đều trả `200`.

Các giới hạn kiểm thử được ghi rõ trong mục 4 và không được suy diễn thành PASS.

## 2. Bảng kết quả 5 mũi

### Mũi 1 — Concurrency và race-condition

| Kịch bản | Kết quả thực đo | Trạng thái |
|---|---|---|
| 10 user tranh cùng `F5,F6` tại `POST /api/showtimes/:id/seats/hold` | `1×200`, `9×409 SEAT_UNAVAILABLE`, `0×500`. Winner `27.19 ms`, losers `109.77–114.37 ms`. | PASS |
| 5 user cùng thanh toán voucher `max_usage=1` | 5 hold `200`, 5 booking `201`, 5 webhook `200`, `1 PAID`, `4 PENDING`, `used_count=1`, `max_usage=1`, transaction `1 MATCHED + 4 LATE_PAYMENT_NEEDS_REFUND`. | PASS |
| Webhook SePay đồng thời với hủy booking | Hold `200`, create `201`, webhook `200`, cancel `409`. Kết quả cuối `PAID`, `2 booking_seats`, transaction `MATCHED`, Stars `+5`. | PASS |
| 5 máy quét cùng QR token | Chính xác `1×200`, `4×409 ALREADY_CHECKED_IN`, `0×500`. | PASS |
| 2 tab cùng tiêu `40 Stars` | `1×201`, `1×400 INSUFFICIENT_STARS`. Cuối cùng có `1 PENDING` booking dùng `40 Stars`. | PASS |

Các kịch bản voucher, webhook/cancel, QR và Stars dùng dữ liệu synthetic được tạo tại D1 local. Không có request nào chạy đến remote D1.

### Mũi 2 — Adversarial fuzzing và business abuse

| Payload hoặc hành vi | HTTP và response quan sát được | Trạng thái |
|---|---|---|
| `seats: ["A1","A1"]` trong quote | `200`, response còn một ghế sau deduplicate | WARN |
| `seats: ["Z99"]` trong quote | `200`, quote có giá `145000` dù Z99 không tồn tại | **FAIL** |
| `seats: []` | `400` | PASS |
| `seats: ["I1"]` | `400 INVALID_SWEETBOX_PAIR` | PASS |
| 9 ghế | `400` | PASS |
| Combo quantity `-5`, `0.5`, `999999` | `400` | PASS |
| Combo ID không tồn tại | `400` | PASS |
| Stars `-20`, `20.5`, `19`, `101`, `999999999`, `null` | `400` | PASS |
| Booking `paymentMethod: cash` | `400 UNSUPPORTED_PAYMENT_METHOD` | PASS |
| Booking thêm `totalAmount`, `status`, `role` với `paymentMethod: sepay` | `201`, status thực tế `PENDING`, total server tính `290000`, role không bị mass-assign | PASS |
| Profile thêm `role`, `isAdmin` và `Origin: https://evil-attacker.com` | `200`, role vẫn MEMBER, mutation vẫn thành công | **FAIL** |
| Cookie session sửa một ký tự | `401` | PASS |
| Dùng lại cookie sau logout | `401` | PASS |
| 12 login fail, mỗi request dùng `CF-Connecting-IP` khác | `12×401`, `0×429` | **FAIL** |
| SQLi, XSS, null byte và Unicode dài trong `q` | Các request đều `200 data=[]`, không stack trace | PASS |
| Webhook `transferType: out` | `200 {success:true, ignored:true}` | PASS |
| Webhook `transferAmount: -50000` | `200 {success:true}`, transaction vẫn được ghi nhận | **FAIL** |
| Webhook content có 2 booking code | `200 {success:true}` | WARN |
| Webhook JSON hỏng | `400 INVALID_JSON` | PASS |
| Webhook body khoảng 600 KB | `200` | **FAIL** |
| QR payload/chữ ký bị sửa | E2E admin fixture `e2e/05-admin-rbac-checkin-and-alerts.spec.ts` sửa 2 ký tự cuối token và quan sát `VÉ KHÔNG HỢP LỆ`; cùng fixture xác nhận QR hợp lệ lần đầu và `VÉ ĐÃ ĐƯỢC SOÁT TRƯỚC ĐÓ` lần hai. Harness này không ghi riêng HTTP status của request tampered. | PASS có điều kiện |
| `POST /api/auth/register` với extra fields | Chưa chạy riêng | BLOCKED |

### Mũi 3 — Browser, mạng và link crawler

| Kiểm thử | Kết quả thực đo | Trạng thái |
|---|---|---|
| Crawler 13 route chính | `13/13` HTTP 200 | PASS |
| Internal link crawler | 122 URL duy nhất, `119` URL HTTP 200, `3` URL fragment không có status riêng, `0` NotFoundPage | PASS |
| Console errors | Chỉ thấy `401` từ `/api/auth/me` khi guest. Không thấy page error hoặc HTTP 5xx | PASS có điều kiện |
| Broken image trong run settle 1.8 giây | `0` ảnh lỗi trong harness này | PASS có điều kiện |
| H1 và alt cơ bản | `alt` thiếu `0`. H1 bằng `0` ở `/`, `/phim-dang-chieu`, `/phim-sap-chieu`, `/khuyen-mai`, `/binh-luan-phim`, `/hoi-dap`, `/booking`. Các route detail còn lại có 1 H1. | **FAIL** |
| Hover 10 vòng qua 4 dropdown | Sau vòng cuối có `0` menu còn visible. Không đủ instrumentation để chứng minh mọi frame không từng mở đồng thời | INCONCLUSIVE |
| Double-click authenticated với delay 1200 ms | Probe Chromium đã đăng nhập đo `POST /seats/hold = 1`, `POST /api/bookings = 1`, nhưng một run đo `POST /api/bookings/:code/cancel = 2` trong cùng double-click với response `200` rồi `409`. Một run trước đó cho cancel `1`, nên hành vi không ổn định và không đạt yêu cầu đúng 1 API call. | **FAIL** |
| Offline reload | Browser nhận `net::ERR_INTERNET_DISCONNECTED` và chuyển sang `chrome-error://chromewebdata/`. Sau online lại, title home phục hồi. UI error state riêng chưa quan sát được | INCONCLUSIVE |
| Back/forward spam 5 vòng | Kết thúc tại `/booking`, không có navigation exception hoặc React page error | PASS có điều kiện |

Run này khác với E2E public trước đó về thời gian chờ ảnh. E2E `e2e/01-public-and-navigation.spec.ts:34-39` vẫn từng fail với 19 URL CDN có `naturalWidth=0`. Hai kết quả phải được giữ riêng, vì CDN timing thay đổi theo run.

### Mũi 4 — D1 invariants

Bộ kiểm tra chạy sau cleanup cuối cho tám điều kiện

| Invariant | Violations |
|---|---:|
| PAID không có ghế | 0 |
| CANCELLED, EXPIRED, REFUNDED còn ghế | 0 |
| Trùng `(showtime_id, seat_code)` trong PAID/PENDING | 0 |
| Available Stars âm | 0 |
| `used_count > max_usage` | 0 |
| PAID thiếu QR hoặc payment transaction | 0 |
| Showtime trỏ room khác cinema | 0 |
| Trùng `(room_id, show_date, show_time)` | 0 |

**Giới hạn quan trọng**  snapshot cuối đã dọn toàn bộ user, booking, hold và payment transaction synthetic, nên các invariant ledger trên được xác nhận ở trạng thái D1 sạch. Kết quả race ở Mũi 1 là bằng chứng populated-data riêng. Không nên coi tám số 0 này là proof cho production data đang có.

### Mũi 5 — Clean-slate migration và pre-flight

- D1 isolated `migration-audit-20261230` áp dụng tuần tự migrations `0001` đến `0008` với exit `0` cho toàn bộ bước.
- Migration table có `8` rows.
- Seed isolated có `24` movies và `6307` showtimes.
- Migration `0008` tạo được `users.gender`, `users.birth_date` và `stars_ledger.expires_at`.
- File DB/project tạm đã được xóa sau kiểm thử.
- `.gitignore` đang ignore `node_modules/`, `.wrangler/`, `dist/`, `.dev.vars`, `playwright-report/` và `test-results/`.
- `public/_headers` tồn tại.
- `public/_redirects` không tồn tại.
- `wrangler.toml` không tồn tại, cấu hình hiện hành là `wrangler.jsonc`.
- Redirect `/* /index.html 200` là fallback SPA chuẩn và không tạo loop nếu `/index.html` được serve như file tĩnh.

## 3. Lỗ hổng mới tái hiện được

### P1 — `RT-AUTH-001` Rate-limit bypass bằng client-controlled IP

**Bằng chứng**  `functions/api/lib/rateLimit.ts:34-39` chọn `CF-Connecting-IP` trước `X-Forwarded-For` mà không xác nhận header đến từ trusted edge. 12 request login thất bại với 12 giá trị `CF-Connecting-IP` khác nhau đều trả `401`, không có `429`.

**Tác động**  Brute-force protection bị chia thành nhiều bucket nếu deployment hoặc reverse proxy cho phép client giữ header này.

**Khắc phục**  Chỉ dùng IP do Cloudflare runtime cung cấp hoặc trusted proxy đã strip header. Không dùng header client tự gửi ở local/proxy không tin cậy.

### P1 — `RT-CSRF-001` CSRF đã tái hiện

**Bằng chứng**  `functions/api/routes/member.ts:25` mutation profile chạy thành công với `Origin: https://evil-attacker.com`, status `200`. Không có Origin/Referer/Fetch Metadata/token check trong `functions/`.

**Tác động**  Website ngoài có thể cố gửi mutation trong phiên cookie đang mở.

**Khắc phục**  Synchronizer token hoặc signed double-submit bound to session, kèm Origin/Fetch Metadata fallback.

### P1 — `RT-WEBHOOK-001` Webhook nhận âm tiền và body không giới hạn

**Bằng chứng**  `functions/api/routes/webhooks.ts:8` chỉ khai báo `transferAmount: z.number()` và không có min. `webhooks.ts:27-33` parse JSON trực tiếp, không có body-size cap. Runtime `transferAmount=-50000` trả `200`, body khoảng `600 KB` trả `200`.

**Tác động**  Transaction rác hoặc payload lớn có thể làm bẩn đối soát, tăng chi phí CPU/memory và làm nghẽn worker.

**Khắc phục**  `z.number().finite().nonnegative().max(...)`, kiểm tra content length ở edge/framework trước khi parse, giới hạn độ dài content và idempotent reject payload không hợp lệ.

### P2 — `RT-QUOTE-001` Quote chấp nhận ghế không tồn tại

**Bằng chứng**  `functions/api/routes/bookingWriteRoutes.ts:27-49` deduplicate và tính giá nhưng không load seat map để xác thực mã ghế. `functions/api/routes/bookingRouteShared.ts:12` chỉ regex `^[A-Z]\d{1,2}$`. `POST /api/bookings/quote` với `Z99` trả `200` và giá `145000`.

**Tác động**  Quote API có thể trả giá cho ghế không tồn tại. Hold path có kiểm tra sâu hơn tại `functions/api/routes/seats.ts:70-76`, nên hiện chưa chứng minh được tạo booking giả từ Z99.

**Khắc phục**  Dùng cùng seat-map validation trong quote và create path, hoặc reject quote nếu ghế không thuộc room.

### P2 — `RT-UI-DOUBLECLICK-001` Double-click hủy đơn vẫn tạo request trùng

**Bằng chứng**  Probe Chromium authenticated đặt delay `1200 ms` cho mutation. `POST /api/showtimes/:id/seats/hold` và `POST /api/bookings` mỗi loại chỉ có `1` request, nhưng `POST /api/bookings/:code/cancel` có một run phát sinh `2` request trong cùng double-click, lần lượt trả `200` và `409`. Nút tại `src/features/booking-flow/ui/PaymentMethodPanel.tsx:115-116` chỉ dựa vào `cancelling` từ React state, nên hai event đến trước khi lần render khóa nút hoàn tất. Một run lặp lại cho `1` cancel, vì vậy lỗi có tính timing-dependent.

**Tác động**  Tăng lưu lượng mutation và phụ thuộc vào việc backend xử lý request trùng. Trong run này không ghi nhận trạng thái booking sai, nhưng UI chưa thỏa cam kết một click chỉ phát sinh một API call.

**Khắc phục**  Dùng guard đồng bộ bằng `useRef` hoặc hàm `once` ngay đầu `cancelPending`, sau đó mới gọi mutation. Giữ kiểm thử Playwright với delay và double-click để chứng minh đúng `1` request.

### P2 — `RT-A11Y-001` Nhiều route thiếu H1

**Bằng chứng**  Browser crawler đo `h1=0` ở home, movie lists, promotions, reviews, FAQ và booking. Toàn bộ ảnh trong run có `alt`, không có unnamed button sau khi tính cả `textContent`.

**Tác động**  Giảm cấu trúc heading cho screen reader và SEO.

**Khắc phục**  Bổ sung đúng một H1 có nội dung phù hợp cho từng route.

## 4. Các kịch bản chưa đủ điều kiện

Không đánh dấu PASS cho các mục sau

- Đăng ký với extra fields chưa chạy riêng.
- QR tampering đã chạy trong E2E admin UI, nhưng chưa ghi riêng HTTP status của request tampered.
- Double-click authenticated đã chạy. Kết quả cancel timing-dependent `1–2` request, còn offline Step 4 chưa tạo được mutation ổn định trong fixture này.
- Link hover chỉ đo trạng thái sau vòng cuối, chưa có trace từng frame.

## 5. Cleanup và kiểm chứng cuối

Sau khi dừng server và test, đã xóa dữ liệu synthetic theo từng bảng và verify local D1

- `e2e_users = 0`
- `glx_bookings = 0`
- `booking_seats = 0`
- `seat_holds = 0`
- `payment_transactions = 0`
- `e2e_vouchers = 0`
- `redteam_showtimes = 0`
- `auth_rate_limits = 0`

Các script/json tạm của red-team đã xóa. Không chạm remote D1, không deploy Cloudflare và không sửa code sản phẩm.

## 6. Ưu tiên khắc phục

1. Khóa IP rate-limit theo trusted edge và thêm CSRF defense.
2. Reject negative/non-finite webhook amount, giới hạn body/content và kiểm thử payload size ở edge.
3. Validate seat existence tại quote path.
4. Thêm H1 cho các route đang thiếu.
5. Giữ regression test cho năm race đã PASS, cùng test mới chứng minh voucher `used_count` không vượt max.
6. Thêm guard đồng bộ cho hủy đơn để loại request trùng, sau đó chạy lại Mũi 3 với seeded authenticated identity cho offline recovery và multi-tab booking flow.
