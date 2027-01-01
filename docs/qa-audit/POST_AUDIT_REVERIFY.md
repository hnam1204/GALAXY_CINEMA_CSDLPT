# DELTA FORENSIC RE-AUDIT REPORT — POST-AUDIT STABILIZATION SPRINT

- **Ngày tái nghiệm thu**: `2027-01-01` (UTC+7)
- **Môi trường**: Localhost (`node:sqlite :memory:`, Hono `apiApp` thật, Vitest, Vite Build x2, Playwright Chromium)
- **Chế độ kiểm toán**: **STRICTLY READ-ONLY** đối với mã sản phẩm (chỉ tạo duy nhất file báo cáo này)

---

## 1. Phán Quyết Cuối

### **GO — SẴN SÀNG COMMIT & DEPLOY PRODUCTION**

> Toàn bộ **1/1 P0 (`DB-01`)**, **11/11 P1 (`IAM-01..PAY-01`)** và **8/8 P2/P3 trọng yếu (`SQL-01/02`, `OPS-03`, `SEC-01`, `UX-01`, `UI-01/02`, `QA-01`, `DEV-01`)** đã được tái tấn công trực tiếp bằng đúng phản ví dụ cũ trên SQLite `:memory:` & Hono thật và xác nhận **ĐÃ ĐÓNG 100%**, không phát sinh regression mới.

---

## 2. Bảng Nghiệm Thu Từng Mã Lỗi (1 P0 + 11 P1 + 8 P2/P3)

| Mã lỗi | Mức độ | Trạng thái | Bằng chứng tái hiện thực tế |
|---|---|---|---|
| **DB-01** | **P0** | **ĐÃ ĐÓNG** | Chạy `0001..0017` với `PRAGMA foreign_keys = ON`: Kịch bản A giữ đủ **6.307/6.307 suất chiếu** (`fkErrors: 0`); Kịch bản B (nâng cấp từ `0014` có đơn `PAID` + ghế + Stars) bảo toàn 100% (`showtimes: 6307, bookings: 1, seats: 1, ledger: 1, fkErrors: 0`) |
| **IAM-01** | **P1** | **ĐÃ ĐÓNG** | `Promise.allSettled` 2 ADMIN đồng thời hạ quyền và đồng thời khóa lẫn nhau → `activeAdminsAfterDemote: 1`, `activeAdminsAfterLock: 1`, mỗi cặp có đúng `1` nhánh bị chặn `409 LAST_ADMIN_PROTECTED` |
| **IAM-02** | **P1** | **ĐÃ ĐÓNG** | `STAFF` gọi `POST /api/admin/checkin` (QR) & `GET /api/admin/orders/:code` (đơn có combo + `checkin_note='secret@mail.vn'`) → `checkinHasTotal: false`, `orderHasTotal: false`, `orderHasNote: false`, `comboHasUnitPrice: false` |
| **CMS-01** | **P1** | **ĐÃ ĐÓNG** | `PATCH { isActive: false }` trên Banner (`title='BT', link_url='/u22', sort_order=5`), Promotion (`summary='PS', content='PC'`), Article (`category='blog', content='AC'`), Combo (`description='CD', image='/fallback-banner.svg'`) → giữ nguyên 100% mọi trường không gửi |
| **AUD-01** | **P1** | **ĐÃ ĐÓNG** | Race 2 hoàn tiền đồng thời trên 1 đơn `PAID` → `refundAudits: 1`, `refundLedger: 1`, nhánh thua trả `loserCode: 'BOOKING_NOT_PAID'`; gọi `resolve` trên tx `MATCHED` trả `404` với `fakeResolveAudits: 0` |
| **AUD-02** | **P1** | **ĐÃ ĐÓNG** | Check-in QR ghi `QR_CHECKIN` không chứa `qrToken` (`qrAuditLogged: true`); ADMIN hủy đơn khách qua `POST /api/bookings/:code/cancel` ghi `ADMIN_BOOKING_CANCELLED` (`adminGuestCancelAudit: 1`); check-in tay, lịch đơn/lô, dọn overlap & resolve đều ghi trong cùng `db.batch()` |
| **OPS-01** | **P1** | **ĐÃ ĐÓNG** | Suất `CLOSED` có đơn `PAID` chặn sửa hàng phòng (`roomResize409: 409`) và chặn tắt rạp (`cinemaOff409: 409`); tạo rạp `isActive: false` (`201`) → `GET /api/cinemas` ẩn hoàn toàn (`inactiveHidden: true`) |
| **OPS-02** | **P1** | **ĐÃ ĐÓNG** | Đóng suất `10:00`, tạo suất trùng `10:15` (`201`), mở lại `10:00` → `409 SHOWTIME_CONFLICT`; 2 batch song song cách 5 phút → `concurrentCreated: 1`; gắn `TEMP TRIGGER` ép lỗi giữa batch → `batchFailStatus: 500`, `leakedRowsAfterRollback: 0` |
| **FIN-01** | **P1** | **ĐÃ ĐÓNG** | Cộng `+20` và trừ `-20` qua `stars-adjust` đều mang `expires_at` cuối năm VN; sau mốc hết hạn tổng `ADMIN_ADJUST` còn lại `adjSumAfterExpiry: 0` (không âm `-20`) |
| **FIN-02** | **P1** | **ĐÃ ĐÓNG** | Voucher `used_count = 3, valid_from = '2027-01-01'`: `PATCH { maxUsage: 1 }` → `400 INVALID_VOUCHER_VALUE`; `PATCH { validTo: '2026-12-31' }` → `400 INVALID_VOUCHER_DATES` |
| **LOG-01** | **P1** | **ĐÃ ĐÓNG** | Object `depth = 8` → `hasTruncated: true` (`"[TRUNCATED]"`); trừ điểm với IPv6 + email/SĐT trong `reason` → `ipMasked: "2001:db8:85a3::/48"`, `noEmail: true`, `noPhone: true`; webhook `id: 'bad@id'` → `400 VALIDATION_ERROR` |
| **PAY-01** | **P1** | **ĐÃ ĐÓNG** | Ép lỗi `500` trong quyết toán SePay → `wh500Status: 500`, `webhook_logs` vẫn ghi `{ outcome: "ERROR", http_status: 500 }`; chuyển thiếu tiền cho đơn quá hạn → cả `payment_transactions.status` lẫn `webhook_logs.outcome` cùng bằng `LATE_PAYMENT_NEEDS_REFUND` |
| **SQL-01/02** | **P2** | **ĐÃ ĐÓNG** | Đủ `6/6` index (`missingIdx: []`); Q26/Q27/Q41/Q59 đều `USING INDEX` / `USING COVERING INDEX`, `0 TEMP B-TREE`; `getUserStarsHistory` áp `LIMIT 50` trong SQL |
| **UX-01** | **P2** | **ĐÃ ĐÓNG** | `GET /api/admin/cms/promotions?limit=51` & `/articles?limit=51` đều trả `400 INVALID_QUERY`; `rawErrAdminCount: 0`; `catalog.test.ts` phủ 100% mã lỗi server |
| **OPS-03** | **P2** | **ĐÃ ĐÓNG** | `scanShowtimeOverlaps` trả `sampleKeepDiffersFromConflict: true` (`0` mẫu có `keepId === conflictId`) |
| **SEC-01** | **P2** | **ĐÃ ĐÓNG** | Đã gắn `enforceAuthRateLimit` cho `POST /admin/showtimes`, `POST/PATCH /admin/vouchers`, `POST /admin/checkin`, `POST /admin/payment-alerts/:id/resolve`, `GET /admin/orders/export` |
| **UI-01/02** | **P2** | **ĐÃ ĐÓNG** | Nối nút **"Thêm rạp mới"** (`AdminCinemasView.tsx`), lọc scope + sửa `maxUsage`/`validTo` (`AdminVoucherPanel.tsx`), tab **E-Voucher** khớp DTO thật (`AdminUserDetailModal.tsx`), đồng bộ `invalidateQueries` cả Admin + Storefront |
| **QA-01** | **P3** | **ĐÃ ĐÓNG** | `qa01Hardcoded: false` (không còn ngày cứng `2027-01-05` trong `adminAuditAndWebhooks.test.ts`) |
| **DEV-01** | **P3** | **ĐÃ ĐÓNG** | `showtimeFormExists: false` (`AdminShowtimeForm.tsx` đã xóa); `overLimitCount: 0` trên toàn repo kể cả `e2e/` (`e2e/05` tách gọn xuống `<= 120` dòng) |

---

## 3. Bảng Số Liệu Thực Đo Tổng Hợp

### Migrations & `EXPLAIN QUERY PLAN` (Q26, Q27, Q41, Q59)
- **Kịch bản A (Clean-slate `0001..0017`, `PRAGMA foreign_keys = ON`)**: `migrations: 17`, `movies: 24`, `showtimes: 6307`, `integrity: ok`, `fkErrors: 0`.
- **Kịch bản B (Upgrade `0014 -> 0017` có đơn `PAID` + ghế + Stars)**: `showtimes: 6307`, `bookings: 1`, `seats: 1`, `ledger: 1`, `integrity: ok`, `fkErrors: 0`.
- **Q26 (`payment_transactions` chi tiết đơn)**: `SEARCH payment_transactions USING INDEX idx_payment_tx_booking_created (booking_id=?)`
- **Q27 (`stars_ledger` chi tiết đơn)**: `SEARCH stars_ledger USING INDEX idx_stars_ledger_booking_created (booking_id=?)`
- **Q41 (quét overlap)**: `SEARCH s USING COVERING INDEX idx_showtimes_status_room_date (status=?)`
- **Q59 (lịch sử Stars chi tiết user `LIMIT 50`)**: `SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)`

### Cổng Kiểm Định Tự Động (Localhost)

| Cổng kiểm định | Kết quả thực đo | Trạng thái |
|---|---|---|
| `npm run typecheck` | Exit `0` | **PASS** |
| `tsc --noEmit --strict` trên `e2e/` | Exit `0` | **PASS** |
| `npm run test` (Vitest) | Exit `0` — **23/23 files**, **85/85 tests PASS** | **PASS** |
| `npm run build` x2 liên tiếp | Exit `0` / `0` — `DETERMINISTIC=True` (SHA-256 `dist/assets` trùng khớp 100%), `0` `.map`, `0` `console.*`, `0` chunk Admin trên `/` | **PASS** |
| `AGENTS.md` (gồm cả `e2e/`) | `overLimitCount: 0`, `BANNED: 0` | **PASS** |
| `npm run test:e2e` (Playwright) | **6/6 PASS** (`1.9m`) — `01`: `14.3s`, `02`: `9.1s`, `03`: `7.2s`, `04`: `14.8s`, `05`: `31.5s`, `06`: `6.6s`; `consoleErrors: 0`, `pageErrors: 0`, `http5xx: 0` | **PASS** |
| `node e2e/helpers/cleanupD1.mjs` | Exit `0` — **19/19 bộ đếm `= 0`** | **PASS** |

```json
{"test_payment_transactions":0,"test_webhook_logs":0,"test_audit_logs":0,"test_booking_combos":0,"test_booking_seats":0,"test_bookings":0,"test_seat_holds":0,"test_stars_ledger":0,"test_sessions":0,"test_vouchers":0,"test_combos":0,"test_promotions":0,"test_articles":0,"test_banners":0,"rate_limits":0,"test_users":0,"test_showtimes":0,"test_rooms":0,"test_movies":0}
```

---

## 4. Danh Sách Lỗi Còn Sót

- **P0**: `0`
- **P1**: `0`
- **Regression mới phát sinh**: `0`

*(Xác nhận Read-Only: không chỉnh sửa bất kỳ file mã nguồn nào trong đợt tái kiểm toán này; chỉ tạo mới duy nhất `docs/qa-audit/POST_AUDIT_REVERIFY.md`.)*
