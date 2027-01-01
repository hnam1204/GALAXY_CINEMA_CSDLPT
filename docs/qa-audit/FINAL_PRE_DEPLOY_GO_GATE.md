# FINAL PRE-DEPLOY GO GATE — CINEMAVERSE

- **Thời điểm kiểm toán**: `2027-01-01 10:18–10:36 UTC+7` (Localhost only, 0 thao tác Cloudflare/D1 remote)
- **HEAD commit**: `2999e8a` (`feat(admin): standardize admin design system and overhaul 14 admin views (light/dark)`) + working tree Đợt 2 Deep Cinema Ops (`0018_deep_cinema_ops.sql`)
- **Chế độ kiểm toán**: Strictly Read-Only trên toàn bộ mã sản phẩm (chứng minh bằng SHA-256 `git ls-files -z` đầu & cuối phiên ở Mục 6)

---

## 1. PHÁN QUYẾT CUỐI & BẢNG ĐIỂM (/100)

> [!CAUTION]
> **PHÁN QUYẾT: `NO-GO — CÒN 2 LỖI P1 MỚI TỪ ĐỢT 2 CẦN VÁ TRƯỚC KHI DEPLOY PRODUCTION`**
>
> Toàn bộ blocker cũ (`P0-01`, `P1-01..04`, `P2-01..06`, `P3-01`), cổng tự động (`typecheck`, `AGENTS.md`, `91/91` Vitest ×2, `2x` Build SHA-256, `6/6` Playwright E2E, `84/84` tổ hợp Chromium Light/Dark × 3 viewport, `10/10` bất biến D1) đều **PASS 100%**. Tuy nhiên, phép thử độc lập trên Hono + SQLite `:memory:` phát hiện **2 lỗi P1 mới phát sinh trong Đợt 2** (`NEW-P1-01` lệch giá server vs `seat_config_json`; `NEW-P1-02` thiếu URL guard trên `movies.trailer`), cùng 3 lỗi P2 và 1 lỗi P3. Cần vá gọn 2 lỗi P1 (và khuyến nghị vá kèm 3 P2 + 1 P3) trước khi deploy Cloudflare Production.

| # | Tiêu chí cổng Go-Live | Điểm | Trạng thái | Ghi chú thực đo |
|---|---|---:|---|---|
| 1 | Migrations (`0001..0018`), Compat `P0-01` & Indexes | **100/100** | PASS | A/B/C PASS (`6.307` suất bảo toàn, `0` `DROP TABLE`, `0` FK error, `missingCount: 0`) |
| 2 | Đóng Blocker cũ (`P1-01..04`, `P2-01..09`, `P3-01/03`) | **95/100** | WARN | `P1-01..04` đóng 100%; còn sót `P2-07` ở `GET /api/admin/audit-logs?limit=51` |
| 3 | Đợt 2 Deep Cinema Ops (Logic & Nghiệp vụ) | **72/100** | **FAIL** | Dính **`NEW-P1-01`** (`priceSeat` bỏ qua `seat_config_json`), **`NEW-P1-02`** (`trailer` nhận `javascript:`), 2 P2, 1 P3 |
| 4 | Bảo mật RBAC Allowlist (`STAFF` `stats`/`seat-map`, CSRF, RL) | **100/100** | PASS | `0` key tài chính/PII rò cho `STAFF`, `401/403/CSRF/RL` đầy đủ |
| 5 | Cổng `/admin/login`, Role Separation & Design System (14×2×3) | **100/100** | PASS | `84/84` tổ hợp `0` overflow, `0` vỡ ảnh, `0` Admin chunk trên `/` & `/booking` |
| 6 | Chất lượng mã (`AGENTS.md`, `tsc --strict`, `errorCatalog`) | **100/100** | PASS | `0` vượt dòng, `0` `any`, `0` bad pattern, `0` sai chiều import, `87/87` mã lỗi |
| 7 | Tự động hóa (`Vitest ×2`, `Build ×2 SHA-256`, `Playwright E2E`) | **100/100** | PASS | `91/91` ×2, `BUILD_SHA_MATCH=True`, `0` `.map`/`console.*`/`debugger`, `6/6` E2E |
| 8 | Toàn vẹn D1 (`I1–I10` & `cleanupD1.mjs`) | **100/100** | PASS | `10/10` bất biến `= 0`, `19/19` bảng test `= 0` |
| | **Tổng điểm trung bình** | **95.9/100** | **NO-GO (2 P1)** | Đạt **GO** ngay sau khi vá `NEW-P1-01` & `NEW-P1-02` |

---

## 2. BẢNG NGHIỆM THU ĐÓNG LỖI CŨ (`P0-01`, `P1-01..04`, `P2-01..09`, `P3-01`)

| Mã cũ | Nội dung kiểm chứng độc lập | Trạng thái | Bằng chứng thực đo (Hono + SQLite `:memory:`) |
|---|---|---|---|
| `P0-01` | Nâng cấp DB cũ `fe3b5a6` qua `verify-schema-compat.mjs` | **ĐÃ ĐÓNG** | Áp dụng 13 câu DDL/DML (`is_ended`, 5 cột `0018`, 6 index, chuyển `status='ended'→is_ended=1`); `GET /api/movies`, `/api/movies/david`, `/api/admin/movies?page=1` đều **`200 OK`** |
| `P1-01` | Khóa bán vé khi `movies.is_ended=1` hoặc `cinemas.is_active=0` | **ĐÃ ĐÓNG** | Cả 2 kịch bản chặn 100%: lập lịch đơn (`400`), lô (`400`), mở lại (`400`), public list (`0` suất), `quote` (`400`), `hold` (`400`), `bookings` (`400`); vé `PAID` cũ vẫn đọc **`200 OK`** |
| `P1-02` | Bảo vệ quota voucher khi còn đơn `PENDING` | **ĐÃ ĐÓNG** | `used=3`, `max=9`, 1 `PENDING` → `PATCH maxUsage=3` bị chặn **`400 INVALID_VOUCHER_VALUE`**; thanh toán trước hạn chuyển **`PAID`** |
| `P1-03` | Batch nguyên tử & audit chính xác | **ĐÃ ĐÓNG** | `skipConflicts=false` khi trùng → **`409 SHOWTIME_CONFLICT`**, `partialRowsWritten=0`, `auditDelta=0`; `skipConflicts=true` tạo `0` suất → `auditDelta=0` |
| `P1-04` | Khử PII SĐT & IPv6 128-bit `/48` trong `audit_logs` | **ĐÃ ĐÓNG** | `after_json`: `"Khach [REDACTED_PHONE] va [REDACTED_PHONE] spam"`, `ip_prefix`: `"2001:db8:0::/48"` (`leakedPhone=false`, `leakedHost7=false`) |
| `P2-01` | Idempotent disable `MEMBER` | **ĐÃ ĐÓNG** | Lần 2 trả **`409 USER_STATUS_UNCHANGED`**, `disableLogCount=1` |
| `P2-02` | Rate-limit hủy hộ dùng chung `admin-cancel:<adminId>` | **ĐÃ ĐÓNG** | Xác nhận trong `functions/api/routes/bookingWriteRoutes.ts` & Vitest `finalGoPatchP2P3.test.ts` PASS |
| `P2-03` | Chặn ngày lịch ảo `2027-02-31` | **ĐÃ ĐÓNG** | `PATCH /api/admin/vouchers/VGUARD` trả **`400 INVALID_VOUCHER_DATES`** |
| `P2-04..06` | E-Voucher status, `is_ended→ended`, `invalidateQueries` | **ĐÃ ĐÓNG** | Pass trên `finalGoPatchP2P3.test.ts` & `useAdminCatalogQueries.ts` / `useAdminSeatMapQueries.ts` |
| `P2-07` | 4 GET list `limit=51` trả tiếng Việt cố định | **VẪN LỖI (1/4)** | `/orders`, `/movies`, `/users` trả `"Tham số truy vấn không hợp lệ."`, nhưng **`GET /api/admin/audit-logs?limit=51`** trả `"Too big: expected number to be <=50"` (`adminAuditRoutes.ts:39`) |
| `P3-01` | Webhook `eventId: " padded "` | **ĐÃ ĐÓNG** | Trả **`400 VALIDATION_ERROR`** |

---

## 3. BẢNG NGHIỆM THU ĐỢT 1 (DESIGN SYSTEM + `/admin/login`) & ĐỢT 2 (DEEP CINEMA OPS)

| Hạng mục | Kết quả | Bằng chứng thực đo |
|---|---|---|
| `/admin/login` + Guest/Member/Staff/Admin Auto-Redirect | **PASS** | Guest vào `/admin/dashboard` → `/admin/login`; `05-admin-rbac-checkin-and-alerts.spec.ts` PASS (Member bị từ chối & logout sạch, Header Admin không hiện `★`, Dark theme cô lập `[data-admin-theme="dark"]`) |
| `STAFF` RBAC Allowlist trên `GET /api/admin/stats` | **PASS** | Quét đệ quy 100% JSON: `staffStatsLeaks: []` (`0` trường tài chính) |
| `STAFF` RBAC Allowlist trên `GET /api/admin/showtimes/:id/seat-map` | **PASS** | Quét đệ quy 100% JSON (gồm cả `seatBookings`): `staffSeatMapLeaks: []` (`0` trường tài chính/PII/QR) |
| `PATCH /api/admin/rooms/:id/seat-map` RBAC + CSRF + Rate-limit + Audit | **PASS** | Guest `401`, Member `403`, Staff `403`, thiếu Origin `403 CSRF_FORBIDDEN`, Admin `200`, `ROOM_SEAT_MAP_UPDATED` ghi `1` dòng; có `enforceAuthRateLimit(..., 60, 15)` tại `adminCinemaRoutes.ts:100` |
| Khóa ghế bảo trì `E7` chặn đặt mới | **PASS** | `POST /seats/hold`, `POST /bookings/quote`, `POST /bookings` đều trả **`400 SEAT_DISABLED`** |
| Khóa ghế đang có `PAID`/`PENDING` (`A1`, `B1`) | **WARN (P2)** | `PATCH /seat-map` trả **`200 OK`** (không chặn `409`). Vé `PAID` cũ vẫn đọc `200 OK` (không hỏng dữ liệu), nhưng thiếu cảnh báo/chặn khóa nhầm ghế đã bán |
| Định giá 3 hạng theo `rooms.seat_config_json` | **FAIL (P1)** | Cấu hình `vipRows: ['B','C']`: `quote(B5)` trả `100.000đ` (lẽ ra `120.000đ`), `quote(D5)` trả `120.000đ` (lẽ ra `100.000đ`) — **`bookingPricing.ts:22-28` hardcode `D-H`** |
| Lập lịch lô 3 hạng giá (`vipPrice < basePrice`) | **WARN (P2)** | `basePrice: -1000` bị chặn `400`, nhưng `basePrice: 120000, vipPrice: 90000` vẫn trả **`201 Created`** |
| Voucher `PERCENT` + `maxDiscount` + `minOrder` | **PASS** | `PCT15` (`15%`, trần `30k`): đơn `100k` giảm `15k`, đơn `300k` kẹp trần đúng **`30k`**, đơn `< minOrder` chặn **`400 VOUCHER_MIN_ORDER`** |
| Combo `category` & `sort_order` | **WARN (P3)** | `PATCH { isActive: false }` bảo toàn 100% `category/sort_order/description/image`; nhưng public `GET /api/combos` vẫn `ORDER BY name` (`contentRepository.ts:13`) |
| Phim Full Metadata & 1-click `isFeatured` | **FAIL (P1)** | Toggle `isFeatured: true` bảo toàn 100% metadata (`is_imax`, `country`, `categories`, `directors`, `trailer`), nhưng `POST /api/admin/movies` chấp nhận `trailer: "javascript:alert(1)"` (**`201`**) |

---

## 4. BẢNG THỰC ĐO TỔNG HỢP (MÔ-ĐUN 1, 4 & 5)

### 4.1. Migrations (`0001..0018`) & `EXPLAIN QUERY PLAN`
- **`0018_deep_cinema_ops.sql`**: `DROP TABLE` = **`false`**; `node scripts/verify-schema-compat.mjs --local` → **`missingCount: 0`**.
- **Kịch bản A (Clean-slate `0001..0018`)**: `18/18` commit, **`6.307/6.307`** suất chiếu, `24` phim, `integrity_check = ok`, `foreign_key_check = []`.
- **Kịch bản B (Upgrade DB có đơn `PAID` + ghế + combo + tx + Stars từ `0015`)**: `18/18` commit, `hashMatch = true` (`6e2d45d9df9e1b22`), `foreign_key_check = []`.
- **Kịch bản C (DB cũ `fe3b5a6` + `verify-schema-compat.mjs`)**: bổ sung `13` câu DDL/DML, `legacyEndedLeft = 0`, `isEndedCount = 1`, `GET /api/movies`, `/api/movies/david`, `/api/admin/movies` = **`200`**.
- **`EXPLAIN QUERY PLAN` nguyên văn**:
  - `stats_today_occupancy`: `SEARCH s USING COVERING INDEX idx_showtimes_status_room_date (status=?)` → `SEARCH r USING COVERING INDEX sqlite_autoindex_rooms_1 (id=?)`
  - `showtime_seat_map_seats`: `SEARCH bs USING INDEX idx_booking_seats_showtime (showtime_id=?)` → `SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?)`
  - `showtime_seat_map_holds`: `SEARCH seat_holds USING INDEX idx_seat_holds_showtime_exp (showtime_id=? AND expires_at>?)`
  - `rooms_by_cinema`: `SEARCH rooms USING INDEX idx_rooms_cinema (cinema_id=?)`
  - `combos_active_sort`: `SCAN combos` + `USE TEMP B-TREE FOR ORDER BY` (bảng nhỏ < 20 dòng, chấp nhận được)

### 4.2. Cổng Tự Động & Chromium Thật
| Cổng kiểm định | Kết quả | Chi tiết thực đo |
|---|---|---|
| `npm run typecheck` + `npx tsc --noEmit` + `e2e` strict `tsc` | **PASS** | Exit `0` cả 3 lệnh (`E2E_TSC_EXIT=0`) |
| Quét `AGENTS.md` (`src/`, `functions/`, `e2e/`) | **PASS** | `over: 0`, `bad: 0` (`any`, `@ts-ignore`, `transition-all`, `100vh`, `window.alert/confirm/prompt`), `importViolations: 0`, `rawAdminToast: 0` |
| `errorCatalog.ts` AST coverage | **PASS** | **`87/87` (100%)** mã `ApiError` backend có ánh xạ tiếng Việt (`missingCodes: []`) |
| `npm run test` (Vitest × 2 lần liên tiếp) | **PASS** | Lần 1: `28/28` file, `91/91` tests (`6.22s`); Lần 2: `28/28` file, `91/91` tests (`0` timeout) |
| `npm run build` (× 2 lần liên tiếp) | **PASS** | `BUILD_SHA_MATCH=True`, `MAP_FILES=0`, `CONSOLE_HITS=0`, `DEBUGGER_HITS=0` |
| Chromium 14 routes × 2 themes × 3 viewports | **PASS** | `routesChecked: 84`, `overflows: []`, `brokenImages: []`, `storefrontAdminChunks: []`, `bookingAdminChunks: []`, `storefrontBgColor: rgb(255, 255, 255)`, `AdminModalFrame` padding `px-6 py-5` (`24px/20px >= 16px`) |
| `npm run test:e2e` (Playwright Chromium) | **PASS** | **`6/6` PASS** (`2.0m`): `01` (13.4s), `02` (9.3s), `03` (7.3s), `04` (14.6s), `05` (41.8s), `06` (7.2s) — `0` consoleErrors, `0` pageErrors, `0` http5xx |
| `node e2e/helpers/cleanupD1.mjs` & 10 Bất biến `I1–I10` | **PASS** | `19/19` bảng test `= 0`; `I1–I10` toàn bộ `= 0` |

---

## 5. DANH SÁCH PHÁT HIỆN MỚI CẦN VÁ TRƯỚC DEPLOY (`P1 → P3`)

1. **[P1] `NEW-P1-01` — Server định giá ghế bỏ qua `rooms.seat_config_json` (Lệch giá UI vs Server)**
   - **Vị trí**: [bookingPricing.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/lib/bookingPricing.ts#L22-L28), [bookingWriteRoutes.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/routes/bookingWriteRoutes.ts#L53-L63)
   - **Hướng vá**: Truyền `seatMap.seatConfig` vào `calculateBookingQuote` → `priceSeat(seatCode, prices, seatConfig)` kiểm tra `seatConfig.sweetboxRows` / `seatConfig.vipRows` trước khi fallback về quy ước `I` / `D-H`.
2. **[P1] `NEW-P1-02` — Thiếu URL Safe Guard trên `movies.trailer` (Chấp nhận `javascript:`)**
   - **Vị trí**: [adminMovieRoutes.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/routes/adminMovieRoutes.ts#L38) & [adminMovieRoutes.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/routes/adminMovieRoutes.ts#L59)
   - **Hướng vá**: Thêm `.refine((v) => v === '' || /^https?:\/\//i.test(v), 'URL trailer phải bắt đầu bằng http:// hoặc https://')` cho cả `createMovieFullSchema` và `updateMovieSchema`.
3. **[P2] `NEW-P2-01` — Cho phép khóa bảo trì ghế đang có đơn `PAID` / `PENDING` còn hạn**
   - **Vị trí**: [adminRoomSeatMapRepository.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/repositories/adminRoomSeatMapRepository.ts#L24-L45)
   - **Hướng vá**: Kiểm tra các ghế **mới thêm** vào `disabledSeats` không có trong `booking_seats` của suất `OPEN/CLOSED` tương lai thuộc đơn `PAID` hoặc `PENDING` còn hạn; nếu trùng trả `409 SEAT_HAS_ACTIVE_BOOKING` (và khai báo mã lỗi vào `errorCatalog.ts`).
4. **[P2] `NEW-P2-02` — Lập lịch lô cho phép `vipPrice < basePrice`**
   - **Vị trí**: [adminShowtimeRoutes.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/routes/adminShowtimeRoutes.ts) (`batchShowtimesSchema`)
   - **Hướng vá**: Thêm `.refine` kiểm tra `(vipPrice === undefined || vipPrice >= basePrice) && (sweetboxPrice === undefined || sweetboxPrice >= basePrice)`.
5. **[P2] `NEW-P2-03` — `GET /api/admin/audit-logs?limit=51` lộ chuỗi Zod tiếng Anh**
   - **Vị trí**: [adminAuditRoutes.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/routes/adminAuditRoutes.ts#L39)
   - **Hướng vá**: Đổi sang `throw new ApiError(400, 'INVALID_QUERY', 'Tham số truy vấn không hợp lệ.')` đồng bộ với `/orders`, `/movies`, `/users`.
6. **[P3] `NEW-P3-01` — Public `GET /api/combos` chưa sắp xếp theo `sort_order ASC`**
   - **Vị trí**: [contentRepository.ts](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/functions/api/repositories/contentRepository.ts#L13)
   - **Hướng vá**: Đổi `ORDER BY name` → `ORDER BY sort_order ASC, name ASC`.

---

## 6. XÁC NHẬN READ-ONLY TUYỆT ĐỐI

- **Số file tracked (`git ls-files -z`)**: `457`
- **`START_SHA256`**: `b95c7272e1e7bf8ba28074e2541752305f2fdfb5842c17cdf53f40146943d93a`
- **`END_SHA256`**: `b95c7272e1e7bf8ba28074e2541752305f2fdfb5842c17cdf53f40146943d93a` (**TRÙNG KHỚP 100%**)
- **Ghi chú working tree**: Repo trước phiên kiểm toán có sẵn thay đổi Đợt 2 chưa commit; phiên kiểm toán chỉ tạo thêm duy nhất file báo cáo `docs/qa-audit/FINAL_PRE_DEPLOY_GO_GATE.md` và không sửa bất kỳ byte nào của mã sản phẩm.
