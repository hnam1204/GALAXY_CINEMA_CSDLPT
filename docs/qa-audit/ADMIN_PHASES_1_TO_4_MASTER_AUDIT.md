# CINEMAVERSE · Kiểm toán tổng thể Admin Dashboard sau Phase 1–4

**NO-GO — CẦN VÁ TRƯỚC**  
01/01/2027 · Giờ Việt Nam · Windows · localhost · `main@fe3b5a6` · Node 24.10.0 · npm 11.19.0 · SQLite 3.50.4

[1. Quyết định](#s1) · [2. Số liệu](#s2) · [3. Bốn phase](#s3) · [4. API và RBAC](#s4) · [5. D1 và SQL](#s5) · [6. Tồn đọng](#s6) · [7. Điều kiện mở bán](#s7) · [8. Phạm vi chỉ đọc](#s8)

<a id="s1"></a>
## 1. Executive Summary và phán quyết

**Dừng triển khai tại migration 0016.** SQLite với khóa ngoại bật đã xóa 6.307 suất chiếu khi thay bảng movies trên DB trắng. Trên bản nâng cấp có đơn PAID, COMMIT bị từ chối. Cả hai DB sau cùng đều báo integrity_check ok. Chỉ kiểm tra cấu trúc hoặc số lượng migration sẽ bỏ sót sự cố. Phải xác nhận bảo toàn dữ liệu trước khi áp dụng bất kỳ thao tác dọn lịch nào.

**23 phát hiện** gồm 1 P0, 11 P1, 9 P2 và 2 P3. Danh sách xếp hạng tại [phần 6](#s6).

**Ba ưu tiên tiếp theo** là giữ được ít nhất một ADMIN hoạt động dưới áp lực ghi đồng thời, giới hạn phản hồi STAFF đúng nghiệp vụ và bảo toàn nội dung khi PATCH. Cần sửa cả các bản ghi audit không phản ánh kết quả ghi. Kết quả 84/84 Vitest và 6/6 Playwright phản ánh đúng các ca hiện có. Fixture tự bổ sung suất chiếu sau migration nên các ca này không phát hiện lịch mẫu biến mất.

| Tiêu chí | Điểm /100 | Căn cứ chấm |
|---|---:|---|
| Kiến trúc và AGENTS.md | 89 | 701 cạnh import đúng tầng, 0 tệp sản phẩm quá dài. Một spec dài 160 dòng và mã không còn dùng, §2. |
| Cô lập bundle | 97 | 0 chunk Admin tại hai đường dẫn khách. 39/39 lượt điều hướng Admin tải đúng trang. Chưa xác minh trên CDN. |
| D1 và hiệu năng | 37 | Mất dữ liệu hoặc chặn nâng cấp ở 0016, mất hai index ở 0017. Kế hoạch Q26–27, Q41, Q45–47. |
| Bảo mật và RBAC | 60 | 43/43 API riêng của ADMIN từ chối STAFF. Hai phản hồi vẫn lộ trường tài chính. Bất biến admin cuối không được giữ khi hai repository ghi đồng thời. |
| Toàn vẹn giao dịch và audit | 51 | 1 bút toán đảo nhưng 2 log hoàn, 404 vẫn có log thành công. Giới hạn voucher và kỳ hết hạn Stars có phản ví dụ. |
| Hoàn thiện Phase 1–4 | 72 | Cả 13 trang hoạt động. Còn thiếu chức năng trong quản lý rạp, voucher, chi tiết người dùng và lỗi bảo toàn dữ liệu CMS. |
| Hợp đồng lỗi và UX | 79 | 86/86 mã API có ánh xạ. Sáu vị trí hiển thị lỗi thô. Hai truy vấn CMS sai phân trang trả 500. |
| Kiểm định tự động | 88 | Toàn bộ cổng tự động qua, build lặp trùng hash. Thiếu kiểm chứng nâng cấp có dữ liệu, cạnh tranh nhiều Admin và PATCH bảo toàn trường. |

Điểm là đánh giá kỹ thuật theo từng tiêu chí, không phải tỷ lệ test. Một lỗi P0 đã đủ chặn phát hành. PASS chỉ áp dụng cho điều kiện có phép đo hoặc dẫn chiếu cụ thể. **NOT VERIFIED** dùng cho phần chưa có bằng chứng trực tiếp. Không suy rộng kết quả local ra hạ tầng Cloudflare.

**Quy ước dẫn nguồn** · `R/` = `functions/api/repositories/`, `H/` = `functions/api/routes/`, `T/` = `functions/api/__tests__/`, `U/` = `src/features/admin/ui/`, `M/` = `src/features/admin/model/`. Số migration xác định duy nhất tệp tại `migrations/`. A1, A2, A3, A4 trong bảng nghiệm thu lần lượt chỉ `T/adminAuditAndWebhooks.test.ts`, `T/adminOrdersAndRevenue.test.ts`, `T/adminCatalogPhase3.test.ts`, `T/adminUsersAndCmsPhase4.test.ts`.

<a id="s2"></a>
## 2. Bảng thực đo tổng hợp

| Cổng | Exit / thời gian | Kết quả thực tế |
|---|---|---|
| `npm run typecheck` | 0 · 7,218 s | PASS · 0 lỗi. `tsconfig.functions.json` kế thừa strict. |
| TypeScript cho E2E và Playwright | 0 · 1,984 s | PASS · 20 tệp dưới e2e và playwright.config.ts. Lệnh dưới bảng. |
| `npm run test` | 0 · 8,762 s | PASS · 22/22 tệp, 84/84 ca, 0 lỗi. Thời gian Vitest 6,21 s. |
| `npm run build` lần 1 | 0 · 9,284 s | PASS · Vite 3,13 s, số liệu tệp bên dưới. |
| `npm run build` lần 2 | 0 · 9,369 s | PASS · Vite 3,01 s, cùng danh sách và digest. |
| `npm run test:e2e` | 0 · 115,477 s | PASS · Chromium 6/6, 0 fail, 0 retry. Runner tự build riêng theo playwright.config.ts. |
| `node e2e/helpers/cleanupD1.mjs` | 0 · 1,644 s | PASS · 19/19 bộ đếm bằng 0 sau khi kiểm tra trình duyệt bổ sung. §8. |
| SQLite RAM · 0001–0017 | 0 của script đo · 397 ms DB trắng, 411 ms nâng cấp | FAIL bảo toàn lịch dù 17/17 commit trên DB trắng. DB có dữ liệu dừng ở 0016. Lỗi SQL được bắt để kiểm tra rollback. |
| Hono + EXPLAIN QUERY PLAN | 0 của script đo | 20 tổ hợp request trả 200. Ghi nguyên 68 kế hoạch tại §5. Có SCAN và TEMP B-TREE. |
| Quét Git / AST | 0 của script đo | 425 tệp Git, 350 TS/TSX. FAIL nếu tính cả spec 05. |
| Network / layout Chromium | 0 của script đo | 2 trang khách + 39 lượt Admin, 0 phản hồi lỗi, 0 pageerror, 0 console error. |
| Git | 0 | Cùng HEAD và cùng SHA-256 của 425 tệp được theo dõi, §8. |

```powershell
$files = (Get-ChildItem -LiteralPath e2e -Recurse -Filter *.ts).FullName
& .\node_modules\.bin\tsc.cmd --noEmit --strict --skipLibCheck --noUnusedLocals --noUnusedParameters --module esnext --moduleResolution bundler --target es2022 --types node $files playwright.config.ts
```

### 2.1. Playwright và phạm vi đo

| Spec | Giây | Kết quả | Console thô / HTTP 4xx chủ đích / bất ngờ | pageerror / 5xx |
|---|---:|---|---|---|
| 01 · Public, navigation, Premium Hall, 404 | 14,9 | PASS | 2 / 2 / 0 | 0 / 0 |
| 02 · Khách, ghế đôi, đăng ký | 9,8 | PASS | 1 / 1 / 0 | 0 / 0 |
| 03 · Combo, F5, hủy đơn | 8,4 | PASS | 2 / 2 / 0 | 0 / 0 |
| 04 · SePay local, thành viên và Stars | 14,6 | PASS | 1 / 1 / 0 | 0 / 0 |
| 05 · RBAC, Dashboard, nghiệp vụ, QR và nhật ký | 33,2 | PASS | 2 / 2 / 0 | 0 / 0 |
| 06 · Tablet và mobile | 6,8 | PASS | 0 / 0 / 0 | 0 / 0 |
| **Tổng trình duyệt** | **87,7** | **6/6** | **8 / 8 / 0** | **0 / 0** |

Dòng cuối cộng thời gian từng spec đã làm tròn. Tổng lệnh gồm khởi động, build, migration, teardown và reporter. `playwright.config.ts:5–31` dùng 1 worker, retries 0, Worker local với D1 riêng. 11 bản ghi Browser guard gồm cả các context khách. `e2e/helpers/browser.ts:4–49` xác nhận từng phản hồi âm và phục vụ nội dung thay thế cho ảnh, font và tài nguyên bên ngoài. Tám thông báo ứng với phim/đơn không tồn tại, thiếu phiên, sai thông tin đăng nhập, voucher sai, mật khẩu sai, QR sai và soát trùng. Không tính các lỗi 500 cố ý ở fixture RAM vào Playwright. `e2e/helpers/adminUsersCms.ts:22–25` reset hạn mức đăng ký trong DB thử nên suite không chứng minh hạn mức cho chuỗi đăng ký dài.

### 2.2. Vệ sinh mã và đồ thị import

| Nhóm theo git ls-files | TS | TSX |
|---|---:|---:|
| src trừ __tests__ | 80 | 128 |
| functions trừ __tests__ | 94 | 0 |
| __tests__ ở hai cây, kể cả helper | 26 | 0 |
| Cấu hình gốc | 2 | 0 |
| e2e | 20 | 0 |
| **Tổng** | **222** | **128** |

Đếm dòng vật lý, bỏ đúng một newline cuối. Có **0/200** TS trong src + functions kể cả test vượt 120, **0/128** TSX vượt 150, **0/2** cấu hình vượt 120. **1/20** TS của E2E vượt 120. Top 10 dùng toàn bộ file được Git theo dõi.

| Hạng | TS | Dòng | TSX | Dòng |
|---:|---|---:|---|---:|
| 1 | `e2e/05-admin-rbac-checkin-and-alerts.spec.ts` | 160 | `src/features/auth/ui/MemberTicketsTab.tsx` | 150 |
| 2 | `functions/api/__tests__/payments.test.ts` | 120 | `src/shared/ui/Modal.tsx` | 150 |
| 3 | `functions/api/repositories/adminUserActionRepository.ts` | 120 | `src/features/admin/ui/orders/AdminOrdersView.tsx` | 149 |
| 4 | `functions/api/routes/adminOrderRoutes.ts` | 120 | `src/pages/MovieDetailPage.tsx` | 149 |
| 5 | `src/features/booking-flow/model/useBookingFlowSync.ts` | 120 | `src/features/booking-flow/ui/TicketSummarySidebar.tsx` | 148 |
| 6 | `functions/api/repositories/adminCmsEditorialRepository.ts` | 119 | `src/features/booking-flow/ui/Step2SeatMap.tsx` | 147 |
| 7 | `functions/api/repositories/adminOrderQueryRepository.ts` | 119 | `src/features/auth/ui/StarsRedeemPanel.tsx` | 146 |
| 8 | `functions/api/repositories/adminRevenueRepository.ts` | 119 | `src/features/booking-flow/ui/Step1SelectShowtime.tsx` | 146 |
| 9 | `src/features/admin/api/adminApiTypes.ts` | 119 | `src/features/showtime/ui/ShowtimeSelector.tsx` | 144 |
| 10 | `functions/api/repositories/adminOrderDetailRepository.ts` | 118 | `src/features/admin/ui/showtimes/AdminShowtimeBatchModal.tsx` | 143 |

- TypeScript Compiler API đếm **0** AnyKeyword ở cả 350 tệp. Quét văn bản tất cả tệp có theo dõi trong src và functions cho 0 ở từng mẫu `@ts-ignore`, `@ts-expect-error`, `transition-all`, `100vh`, `window.alert`, `window.confirm`, `window.prompt`, `console.log`. Log cấu trúc ở `functions/api/middleware/requestAudit.ts:21–26` dùng console.info. Không tìm thấy chuỗi Galaxy Cinema không phân biệt hoa thường trong src, functions, scripts, index.html và public dạng văn bản. Không tính tên rạp riêng, định danh, dữ liệu lịch sử trong migrations hoặc tài liệu.
- Phân giải alias, đường dẫn tương đối, import động literal và re-export. Trong 701 cạnh nội bộ giữa app → pages → features → shared, 0 đi ngược tầng, 0 đi thẳng vào nội bộ feature khác. Kiểm tra không biểu diễn đường dẫn tạo động không phải literal.
- Từ `src/main.tsx` và `functions/worker.ts` có bốn tệp ngoài đồ thị chính. `functions/api/[[route]].ts` là entry theo quy ước Pages. `R/adminRepository.ts` và `src/features/booking-flow/model/combosData.ts` đã có trước kỳ này. `U/AdminShowtimeForm.tsx:14` không còn consumer sau khi bỏ `6918edd:src/features/admin/ui/AdminCatalogTab.tsx:3,13`.
- Dò symbol xuất có tên, loại default và re-export, không coi sử dụng trong cùng module là consumer ngoài. 103 ứng viên thiếu consumer ngoài, trong đó 34 tên mới so với 6918edd. Phần lớn là type/interface hoặc helper dùng nội bộ như `functions/api/lib/csvSafe.ts:3,11–12`. `M/useAdminCatalogQueries.ts:40` chỉ có khai báo useCreateCinemaMutation, không có caller trong src. Không kết luận 103 đoạn mã chết. Danh sách ứng viên **mới** để rà soát phạm vi export nằm dưới đây.

<details><summary>34 export mới không thấy consumer ngoài tệp</summary>

- `functions/api/lib/csvSafe.ts:3` · escapeCsvCell
- `functions/api/repositories/adminCatalogVoucherRepository.ts:7` · AdminVoucherRichItem
- `functions/api/repositories/adminCinemaRepository.ts:6` · AdminCinemaItem
- `functions/api/repositories/adminCinemaRepository.ts:10` · AdminRoomItem
- `functions/api/repositories/adminCmsBannerRepository.ts:6` · AdminBannerItem
- `functions/api/repositories/adminComboRepository.ts:6` · AdminComboItem
- `functions/api/repositories/adminMovieRepository.ts:6` · AdminMovieStatus
- `functions/api/repositories/adminMovieRepository.ts:7` · AdminMovieRecord
- `functions/api/repositories/adminMovieRepository.ts:11` · AdminMovieListFilters
- `functions/api/repositories/adminPaymentRepository.ts:7` · PaymentAuditMeta
- `functions/api/repositories/adminRevenueRepository.ts:4` · RevenueSummaryResponse
- `functions/api/repositories/adminShowtimeBatchRepository.ts:7` · BatchShowtimeInput
- `functions/api/repositories/adminShowtimeBatchRepository.ts:13` · BatchConflictItem
- `functions/api/repositories/adminShowtimeListRepository.ts:6` · AdminShowtimeListFilters
- `functions/api/repositories/adminShowtimeListRepository.ts:11` · AdminShowtimeListItem
- `functions/api/repositories/adminShowtimeOverlapRepository.ts:6` · OverlapFilters
- `functions/api/repositories/adminShowtimeOverlapRepository.ts:12` · OverlapSample
- `functions/api/repositories/adminUserQueryRepository.ts:7` · AdminUserListFilters
- `functions/api/repositories/adminUserQueryRepository.ts:12` · AdminUserRow
- `functions/api/repositories/auditLogRepository.ts:5` · AuditLogEntryInput
- `functions/api/repositories/auditLogRepository.ts:17` · AuditLogItem
- `functions/api/repositories/auditLogRepository.ts:31` · AuditLogListFilters
- `functions/api/repositories/webhookLogRepository.ts:13` · WebhookLogInput
- `functions/api/repositories/webhookLogRepository.ts:25` · WebhookLogItem
- `functions/api/repositories/webhookLogRepository.ts:39` · WebhookLogListFilters
- `src/features/admin/api/adminCatalogApi.ts:17` · AdminRoomRecord
- `src/features/admin/api/adminOrdersApi.ts:6` · AdminOrderStatusCounts
- `src/features/admin/api/adminOrdersApi.ts:10` · AdminOrderListItem
- `src/features/admin/api/adminOrdersApi.ts:18` · AdminOrderDetail
- `src/features/admin/api/adminOrdersApi.ts:35` · AdminRevenueSummary
- `src/features/admin/api/adminUsersCmsApi.ts:4` · AdminUserItem
- `src/features/admin/api/adminUsersCmsApi.ts:9` · AdminUserDetail
- `src/features/admin/model/useAdminCatalogQueries.ts:40` · useCreateCinemaMutation
- `src/features/admin/model/useAdminTheme.ts:4` · AdminTheme

</details>

### 2.3. Build lặp và cô lập Admin

| Lượt | Tệp dist / asset / JS | Raw / gzip asset, byte | .map / console.* / debugger | SHA-256 của dist/assets |
|---|---|---|---|---|
| 1 | 65 / 52 / 51 | 928858 / 291678 | 0 / 0 / 0 | `770c67606b46c1ca9cc74f1d8c872e9bbf9eea9fc3562de171b8bb4a134b720a` |
| 2 | 65 / 52 / 51 | 928858 / 291678 | 0 / 0 / 0 | `770c67606b46c1ca9cc74f1d8c872e9bbf9eea9fc3562de171b8bb4a134b720a` |

Đọc đệ quy, sắp tên tương đối tăng dần, chuẩn hóa dấu phân cách thành /, đưa lần lượt tên UTF-8, byte NUL rồi nội dung gốc vào SHA-256. Gzip từng tệp bằng zlib.gzipSync rồi cộng byte. Quét toàn bộ JS tĩnh và tìm .map trong dist. `src/app/router.tsx:24–37,47–68` khai báo 14 entry Admin lazy, gồm shell và 13 trang. `src/pages/admin/AdminShellPage.tsx:1–4` chứa AdminLayout, không có tệp AdminLayout riêng.

| Toàn bộ chunk Admin theo tên build | Raw B | Gzip B | Lượt tải /39 trang Admin |
|---|---:|---:|---:|
| `AdminAlertsPage-X8v763Dj.js` | 563 | 393 | 3 |
| `AdminAuditPage-ATVO0-gn.js` | 5874 | 2143 | 3 |
| `AdminCatalogPage-CIkr0ItA.js` | 8525 | 2847 | 3 |
| `AdminCheckinPage-lYxi5o-P.js` | 4459 | 1860 | 3 |
| `AdminCinemasPage-BuiqmUKd.js` | 7741 | 2571 | 3 |
| `AdminCmsPage-B-yb5Sa5.js` | 16254 | 3794 | 3 |
| `AdminDashboardPage-FPSb9NsM.js` | 5932 | 2239 | 3 |
| `AdminMoviesPage-CkFwjBZG.js` | 8966 | 2979 | 3 |
| `AdminOnlyGuard-B__vpVBD.js` | 812 | 517 | 24 |
| `AdminOrdersPage-D5Nj-MDV.js` | 12721 | 3991 | 3 |
| `AdminPaginationBar-1gkwvmzi.js` | 995 | 477 | 21 |
| `AdminPaymentAlertsPanel-DW1yLYKL.js` | 3846 | 1852 | 6 |
| `AdminRevenuePage-Bs5JU3Cb.js` | 7755 | 2597 | 3 |
| `AdminShellPage-CBXSciiu.js` | 9470 | 3388 | 39 |
| `AdminShowtimesPage-CAurMnIc.js` | 13928 | 4327 | 3 |
| `AdminUsersPage-B_cC65yW.js` | 11508 | 3548 | 3 |
| `AdminWebhooksPage-CiYmWR2o.js` | 4293 | 1729 | 3 |
| `useAdminCatalogQueries-Br-G7Z9r.js` | 3704 | 866 | 12 |
| `useAdminLogsQueries-Dm_kU4mz.js` | 647 | 358 | 39 |
| `useAdminOrdersQueries-ConJVRYA.js` | 1904 | 621 | 6 |
| `useAdminQueries-uLZf3jF4.js` | 1886 | 657 | 15 |
| `useAdminUsersCmsQueries-C4uxTW74.js` | 3908 | 841 | 6 |
| **22 chunk** | **135691** | **44595** | |

**Đo network Chromium riêng** trên 127.0.0.1:18791, bản build thật, phiên ADMIN giả trong D1 E2E. Tải trực tiếp từng URL bằng page.goto, chờ networkidle, service worker tắt. Trang khách `/` có 13 JS, `/booking` có 10 JS, cả hai nhận HTTP 200 và **0/22** chunk Admin. Mỗi lần mở Admin đều có đúng shell và page tương ứng, 0 page khác. Các chunk hook và UI dùng chung tải tùy trang. Không suy ra toàn bộ byte vendor thuộc riêng một khu vực.

| Route trực tiếp | 1440×900 | 768×1024 | 390×844 | JS Admin desktop | Tổng JS desktop |
|---|---|---|---|---:|---:|
| `/admin/dashboard` | 200/0 | 200/0 | 200/0 | 5 | 12 |
| `/admin/orders` | 200/0 | 200/0 | 200/0 | 6 | 14 |
| `/admin/revenue` | 200/0 | 200/0 | 200/0 | 5 | 13 |
| `/admin/checkin` | 200/0 | 200/0 | 200/0 | 4 | 11 |
| `/admin/alerts` | 200/0 | 200/0 | 200/0 | 5 | 13 |
| `/admin/movies` | 200/0 | 200/0 | 200/0 | 6 | 14 |
| `/admin/cinemas` | 200/0 | 200/0 | 200/0 | 5 | 13 |
| `/admin/showtimes` | 200/0 | 200/0 | 200/0 | 5 | 12 |
| `/admin/catalog` | 200/0 | 200/0 | 200/0 | 6 | 13 |
| `/admin/users` | 200/0 | 200/0 | 200/0 | 6 | 14 |
| `/admin/cms` | 200/0 | 200/0 | 200/0 | 6 | 14 |
| `/admin/webhooks` | 200/0 | 200/0 | 200/0 | 5 | 13 |
| `/admin/audit` | 200/0 | 200/0 | 200/0 | 5 | 13 |

Mỗi ô viewport ghi HTTP / số pixel tràn ngang ở document. 39/39 lượt có main với nội dung, 1 phần tử data-admin-theme, không hiện trang lỗi hoặc bị từ chối, không có 4xx/5xx hay pageerror. Theme chuyển light → dark, localStorage giữ dark. Về `/` còn 0 phần tử theme và body giữ bg-white. Drawer mở từ dashboard làm số request log tăng từ 0 lên 2. Drawer z=50 theo CSS tính toán, Modal z=80, Toast z=90, progress z=95 theo `U/AdminActivityDrawer.tsx:43`, `src/shared/ui/Modal.tsx:102`, `src/shared/feedback/ToastViewport.tsx:28`, `src/shared/ui/RouteProgressBar.tsx:53`. **NOT VERIFIED** chồng lớp khi đồng thời bật nhiều overlay trên mọi kích thước, cắt chữ từng ô, thiết bị thật và font CDN. Không dùng scrollWidth để kết luận toàn bộ chi tiết thị giác.

<a id="s3"></a>
## 3. Bảng nghiệm thu chi tiết 4 Phase

Đối chiếu mã tại HEAD với Vitest, Chromium và các phép đo bổ sung qua Hono. Các phép đo gọi apiApp.request và repository dùng adapter SQL thật của `T/sqliteD1.ts` trên SQLite trong RAM, cùng ba tài khoản giả, một phòng và một đơn có ghế, combo, thanh toán và Stars. Các kịch bản được tách riêng. Kết quả chạy trực tiếp repository được ghi rõ để phân biệt với HTTP.

### 3.1. Phase 1 · Shell, audit và vận hành

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Host dùng chung và chia route | ĐẠT | `src/app/router.tsx:24–37,47–68`, `src/app/layouts/RootShell.tsx:11–13` đặt FeedbackDialogHost, ToastViewport và AuthModal một lần. `src/app/layouts/MainLayout.tsx:7–14`, `U/AdminLayout.tsx:50,74–103` không tạo lại chúng. 39 lượt tải ở §2.3. |
| Theme và drawer | ĐẠT | `M/useAdminTheme.ts:3,15–27`, `U/AdminActivityDrawer.tsx:12–13`, `M/useAdminLogsQueries.ts:9–21`. Đo cv_admin_theme = dark sau đổi theme, về trang khách không còn scope. Mở drawer mới phát sinh 2 request. |
| KPI và SVG 7 ngày VN | ĐẠT | `R/adminStatsRepository.ts:7–14,44–50,63–72`, `U/AdminRevenueChart.tsx:15–23`. ADMIN stats HTTP 200, dailyRevenue7d.length = 7. STAFF không nhận chuỗi tiền. A1:65–85 và spec 05:61–65. |
| Audit và webhook, modal trước/sau | ĐẠT | `H/adminAuditRoutes.ts:47–55`, `U/AdminAuditView.tsx:100,115–126`. Bộ lọc có phân trang, modal hiển thị JSON trước/sau. A1:58–85 và spec 05:138–159 qua. Xem Q00–03. |
| Mọi thay đổi có nhật ký cùng giao dịch | CHƯA ĐẠT | 23/28 route ghi có cấu trúc batch kèm audit ở mọi nhánh ghi. 5 ngoại lệ tại §4. Hai lần thử hoàn đồng thời ở repository sinh 2 log cho 1 lần đổi trạng thái. `R/adminOrderDetailRepository.ts:100–116`. |

### 3.2. Phase 2 · Đơn hàng, doanh thu và CSV

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Danh sách, tìm kiếm, KPI và cột | ĐẠT | `U/orders/AdminOrdersView.tsx:28,36,64,76–81,116–143` mặc định 20, chip trạng thái và bật/tắt theo nhóm cột. `R/adminOrderQueryRepository.ts:19–39,46–52,81–101`. limit 50 → 200, 51 → 400 INVALID_QUERY. Các nhánh status, GLX, điện thoại, ngày và page 2 trả 200, Q08–22. |
| Chi tiết và phân quyền | ĐẠT MỘT PHẦN | A2:12–24 kiểm tra danh sách. Chi tiết trả ghế và combo, có thêm giao dịch và sổ điểm cho ADMIN. `R/adminOrderDetailRepository.ts:40–46` vẫn cho STAFF đơn giá và ghi chú. |
| Hủy PENDING | ĐẠT MỘT PHẦN | `R/adminOrderDetailRepository.ts:71–86`, A2:26–30. Hono 200, CANCELLED, seat_snapshot = `["A1"]`, ghế còn 0. Ca hủy lần nữa trả 409. URL hủy chung cho ADMIN thiếu audit, §6. |
| Hoàn PAID, chống lặp và chặn đã soát | ĐẠT MỘT PHẦN | `R/adminOrderDetailRepository.ts:90–116`, A2:32–51. Hai request Hono chạy cạnh nhau cho 200 và 409 BOOKING_NOT_PAID, REFUNDED, snapshot A1, 1 REFUND và 1 log. Vé đã soát thật trong fixture trả 409 BOOKING_ALREADY_CHECKED_IN. Khi hai lời gọi repo cùng đọc PAID, log bị nhân đôi. |
| Báo cáo ngày VN, rạp và phim | ĐẠT | `R/adminRevenueRepository.ts:17–117`, `functions/api/lib/vnDateRange.ts:33–45`, `U/revenue/AdminRevenueView.tsx:73–108`. Mặc định 7 ngày, grossPaidAmount 100000, actualReceivedAmount 100000, refundedAmount 0, 1 rạp và 1 phim. Tách totalVoucherDiscount và totalStarsDiscount. Khoảng 01/01–01/04/2026 trả 400 INVALID_DATE_RANGE, trần 90 ngày. A2:43–74, Q30–35. |
| CSV và dấu vết export | ĐẠT | `H/adminOrderRoutes.ts:63–93`, `functions/api/lib/csvSafe.ts:1–14`, `R/adminOrderQueryRepository.ts:113–118`. 2.000 đơn trả 200 và 1 ORDERS_EXPORTED. 2.001 trả 400. Kiểm tra ô và header tại §4. |

**Quy ước kế toán cần giữ khi đọc số liệu.** Khoảng báo cáo dùng [đầu ngày VN, đầu ngày kế tiếp) quy đổi UTC. Tổng đơn và tiền hoàn theo COALESCE(paid_at, created_at) của đơn. Khoản thu theo created_at của giao dịch MATCHED hoặc OVERPAID_MATCHED. Đơn hoàn làm thay đổi tổng của ngày thanh toán gốc. **NOT VERIFIED** thời điểm hoàn tiền ngân hàng và đối soát tiền thực nhận bên ngoài vì chỉ dùng giao dịch giả.

### 3.3. Phase 3 · Danh mục, lịch và dọn trùng

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Phim | ĐẠT MỘT PHẦN | `R/adminMovieRepository.ts:24–48,66–115`, A3:14–24. Tạo 201, trùng slug 409, sửa 200, chuyển ended khi có suất OPEN sắp tới 409. Điều kiện chỉ xét ngày từ hôm nay theo VN. Vòng đời dùng ended, không có DELETE. |
| Rạp và phòng | CHƯA ĐẠT | `R/adminCinemaRepository.ts:14–16,63–71,104–112`, A3:26–44. Tạo rạp và phòng 201. PENDING còn hạn + OPEN chặn sửa phòng và tắt rạp 409. CLOSED + PAID cho cả hai 200. `R/cinemaRepository.ts:22` vẫn liệt kê rạp vừa tắt. Hook tạo rạp chưa có nơi gọi trong UI. |
| Tạo lịch đơn và theo lô | ĐẠT MỘT PHẦN | `R/adminCatalogShowtimeRepository.ts:31–54`, `R/adminShowtimeBatchRepository.ts:30–34,43–94`, A3:46–56. Lô 100 trả 201, tạo 100, batch 40+40+20. Lô 110 trả 400 BATCH_LIMIT_EXCEEDED. Lô 4 suất qua nửa đêm có 1 xung đột, skipConflicts=false → 409 và 0 dòng mới, true → 201 và 3 dòng. DB có 23:30, thêm 00:30 hôm sau → 409. Kiểm tra trước khi ghi lô, chưa có nguyên tử xuyên các batch. |
| Vòng đời suất | CHƯA ĐẠT | `R/adminShowtimeListRepository.ts:66–95`, A3:40–44. Hủy có lý do khi PAID và PENDING còn hạn đều 409 SHOWTIME_HAS_ACTIVE_BOOKINGS. OPEN → CLOSED 200. Thêm suất chồng giờ 201 trong lúc đóng, mở lại 200, scan thấy 1 xung đột. |
| Quét và dọn | ĐẠT MỘT PHẦN | `R/adminShowtimeOverlapRepository.ts:22–114`, A3:63–75. dryRun 0 thay đổi. Dọn thật trên bản sao RAM giữ suất PAID, tái kiểm tra PAID/PENDING khi UPDATE, tối đa 45 ID. Ca vé bán ở suất sau có keepId trùng conflictId, còn 2 OPEN. Chi tiết 5.496 và 5.124 tại §5. |
| Combo | ĐẠT MỘT PHẦN | `R/adminComboRepository.ts:25–67`, `H/adminCatalogRoutes.ts:38–44,84–94`, A3:77–81. Tạo 201 và tắt 200, dòng vẫn còn. Chỉ PATCH isActive làm độ dài mô tả và ảnh cùng về 0. |
| Voucher | ĐẠT MỘT PHẦN | `R/adminCatalogVoucherRepository.ts:26–46,83–104`, A3:81–84. Hai query scope PUBLIC và STARS_REWARD đều 200, mỗi nhóm có đúng 1 mẫu tương ứng theo owner_user_id. PATCH chấp nhận hạn cuối trước ngày đầu và maxUsage thấp hơn used_count. `U/AdminVoucherPanel.tsx:17–31,43,74–90` và `src/features/admin/api/adminApi.ts:50–51,77–80` thiếu luồng lọc scope, sửa hạn và trần sử dụng. |

Quy tắc giao nhau trong mã là khoảng nửa mở [bắt đầu, kết thúc + 15 phút). Khi suất sau bắt đầu đúng cuối 15 phút dọn phòng thì hai khoảng không giao nhau. Quy tắc này cũng được dùng để đếm cặp kề nhau.

### 3.4. Phase 4 · Người dùng, Stars và nội dung

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Tìm và phân trang người dùng | ĐẠT | `R/adminUserQueryRepository.ts:18–58`, `H/adminUserRoutes.ts:41–48`. role + ACTIVE, email và điện thoại trả 200, Q42–50. Tìm tên giả chung trả 3 người dùng, limit 51 → 400 INVALID_QUERY. |
| Chi tiết, hạng, chi tiêu, Stars, đơn, E-Voucher | ĐẠT MỘT PHẦN | `R/adminUserQueryRepository.ts:80–102`, `U/users/AdminUserDetailModal.tsx:68–79,106–128`. API trả hạng, chi tiêu năm, 20 đơn gần nhất, tối đa 50 dòng Stars sau khi đọc hết, QR đặt null. Modal thiếu E-Voucher. `src/features/admin/api/adminUsersCmsApi.ts:9–13` khai báo value/isActive, dữ liệu thật trả discountValue, minOrder, expiresAt, isUsed, isExpired và code. |
| Đổi role, khóa, mở khóa, hủy phiên | ĐẠT MỘT PHẦN | `R/adminUserActionRepository.ts:15–74`, A4:22–45. Khóa và đổi role đều xóa 1/1 phiên. Tự khóa, tự hạ quyền trả 400. Thử đồng thời ở repository còn 0 ADMIN active, §4. |
| Điều chỉnh điểm | ĐẠT MỘT PHẦN | `R/adminUserActionRepository.ts:78–119`, A4:48–52. +20 và −20 trả 201, thêm −1 trả 400 INSUFFICIENT_STARS. Giả lập hết hạn dòng cộng làm tổng khả dụng trước khi chặn hiển thị còn −20. |
| Banner | ĐẠT MỘT PHẦN | `U/cms/AdminCmsBannersTab.tsx:37–61,80–89,103`, A4:54–62. Có sortOrder, preview, xác nhận trước khi xóa. Tạo 201, sửa và xóa 200. PATCH chỉ để ẩn làm mất link và đổi thứ tự 5 → 0. |
| Khuyến mãi, bình luận và blog | CHƯA ĐẠT | `U/cms/AdminCmsPromotionsTab.tsx:45–47,75`, `U/cms/AdminCmsArticlesTab.tsx:38–50,86`, A4:64–74. Tạo 201, trùng slug 409. Ẩn bằng PATCH 200 làm mất nội dung cả hai bảng. |
| Phản ánh ra storefront | ĐẠT MỘT PHẦN | `R/contentRepository.ts:16–46`. So sánh nguyên dãy ID với SQL is_active=1 khớp cả 12 banner (sort_order, id), 8 khuyến mãi (name), 8 bài (COALESCE(created_at,published_at) DESC, id DESC). Từng mẫu mới hiện sau tạo và biến mất sau khi ẩn tại API. `src/features/hero-banner/ui/HeroCarousel.tsx:10,24–30,62` chỉ lấy 8 ảnh và không dùng mọi link CMS làm đích điều hướng. |

### 3.5. TanStack Query sau mutation · ĐẠT MỘT PHẦN

| Thao tác | Nguồn và phạm vi được làm mới | Khoảng trống |
|---|---|---|
| Phim | `M/useAdminCatalogQueries.ts:27,33` dùng prefix admin | Thiếu danh sách và chi tiết phim khách. |
| Rạp, phòng | `M/useAdminCatalogQueries.ts:42,48,62,69` làm mới các nhóm rạp/phòng | Thiếu public, audit và các lịch phụ thuộc. |
| Lịch và dọn trùng | `M/useAdminCatalogQueries.ts:80,87,97`, `M/useAdminQueries.ts:58` có các key lịch | Không đồng đều giữa luồng tạo đơn lẻ, batch và dọn, thiếu một phần dữ liệu khách hoặc audit. |
| Combo và voucher | `M/useAdminCatalogQueries.ts:106,112`, `M/useAdminQueries.ts:66,75` cập nhật nhóm quản trị | Thiếu nhóm khách liên quan đến combo và voucher thành viên. |
| Đơn | `M/useAdminOrdersQueries.ts:31–37,46–52` danh sách, chi tiết, stats, doanh thu, audit | Chưa làm mới đầy đủ chi tiết user, vé thành viên, điểm và sơ đồ ghế. |
| Check-in và cảnh báo | `M/useAdminQueries.ts:46–50,88–91` | Check-in thiếu danh sách/chi tiết đơn và audit. Resolve làm mới rộng khi refunded=true, nhánh còn lại chỉ làm mới cảnh báo. |
| Người dùng | `M/useAdminUsersCmsQueries.ts:34,41,48` dùng nhóm admin | Thiếu auth/member. Việc xóa phiên phía server không tự làm mới cache của tab khác. |
| CMS | `M/useAdminUsersCmsQueries.ts:57–100` làm mới danh sách quản trị và public liên quan | Thiếu chi tiết theo slug và audit. `H/content.ts:7–23` còn có max-age=60 và stale-while-revalidate=300. |

Đối chiếu tĩnh các key tại `src/features/editorial-home/model/useEditorialData.ts:12–31` (article-detail, promotion-detail), `src/features/movie-catalog/model/useMovieQueries.ts:8–24` (movies, movie-detail), `src/features/showtime/model/useShowtimeData.ts:8` (cinemas) và `src/features/booking-flow/model/useCombos.ts:5` (combos). **NOT VERIFIED** thời gian làm mới xuyên tab, qua cache trình duyệt hoặc CDN sau từng mutation. Phép so sánh ID gọi Hono trực tiếp.

<a id="s4"></a>
## 4. Ma trận kiểm toán 100% API routes và RBAC

AST TypeScript lấy các lời gọi method có path tĩnh, đối chiếu từng cặp method + path với danh sách đăng ký của Hono. **82/82 trùng**, 41 GET, 27 POST, 12 PATCH, 2 DELETE. Không cộng middleware, handler 404 hay method ngầm. `functions/api/app.ts:30–31` áp dụng /api và middleware chung. So với mốc 42 là **+40**. Riêng giai đoạn sau hardening, AST của 6918edd có 44, gồm 11 Admin. Git diff b6441d8 → 6918edd đã thêm GET /api/admin/rooms và GET /api/auth/session. 4 Phase thêm **38**, toàn bộ thuộc Admin, giữ 44 cặp cũ.

- **Ghi chú** ghi HTTP theo thứ tự **GUEST / MEMBER / STAFF / ADMIN**. Đo qua app Hono với phiên giả, đơn thuộc MEMBER, Origin hợp lệ. Gọi ghi với body tối thiểu, thường là `{}`, riêng STAFF check-in dùng QR hợp lệ. Mã 400/404/409 sau khi qua guard phản ánh input, đối tượng mẫu hoặc trạng thái. Bằng chứng thành công nghiệp vụ nằm ở §3 và §4.3. Webhook thử thiếu khóa ở cả 4 vai trò.
- **Auth** Phiên = requireAuth, Tùy chọn = optionalAuth, Mở = không bắt phiên. **Role** A/S/M là ADMIN/STAFF/MEMBER, Chủ là chính chủ đơn theo `H/bookingRouteShared.ts:46–54`. CSRF 403 là phép thử thiếu cả Origin và Referer. GET không áp dụng kiểm tra này.
- **RateLimit** ghi số lượt / số phút của enforceAuthRateLimit, mặc định 15 phút tại `functions/api/lib/rateLimit.ts:4–8`. Đây là cấu hình trong mã, chưa đo tải đến mọi ngưỡng. Một số route dùng chung khóa. **Zod** B = body, Q = query, P = path param. Các trường không ghi B, Q hoặc P không được tính là đã qua Zod, kể cả khi kiểm tra thủ công. Chỉ 3 route có P cho code đơn Admin. Dấu — chỉ không có hoặc không áp dụng.
- **Audit Log?** xét audit_logs cho hành động nghiệp vụ. Batch thể hiện cấu trúc ghép lệnh, chưa bảo đảm UPDATE đổi đúng 1 dòng. Sau = .run() riêng sau thay đổi, Riêng = ghi nhận export, Webhook = webhook_logs. requestAudit là log vận hành riêng.

### 4.1. Nhóm quản trị · 49 route

| Method | Path | File:Line | Auth | Role | CSRF | RateLimit | Zod (Body/Query/Param) | Audit Log? | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|
| GET | `/api/admin/audit-logs` | `H/adminAuditRoutes.ts:47` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| GET | `/api/admin/webhook-logs` | `H/adminAuditRoutes.ts:52` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| GET | `/api/admin/rooms` | `H/adminCatalogRoutes.ts:48` | Phiên | A | — | — | — | — | 401/403/403/200 · GET xét cinemaId thủ công |
| POST | `/api/admin/showtimes` | `H/adminCatalogRoutes.ts:55` | Phiên | A | 403 | — | B | Sau | 401/403/403/400 |
| GET | `/api/admin/vouchers` | `H/adminCatalogRoutes.ts:60` | Phiên | A | — | — | Q | — | 401/403/403/200 · GET không lọc trả toàn bộ |
| POST | `/api/admin/vouchers` | `H/adminCatalogRoutes.ts:71` | Phiên | A | 403 | — | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/vouchers/:code` | `H/adminCatalogRoutes.ts:78` | Phiên | A | 403 | — | B | Batch | 401/403/403/404 |
| GET | `/api/admin/combos` | `H/adminCatalogRoutes.ts:83` | Phiên | A | — | — | — | — | 401/403/403/200 |
| POST | `/api/admin/combos` | `H/adminCatalogRoutes.ts:84` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/combos/:id` | `H/adminCatalogRoutes.ts:89` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| POST | `/api/admin/checkin` | `H/adminCheckinRoutes.ts:12` | Phiên | A,S | 403 | — | B | QR thiếu, tay sau | 401/403/200/400 · QR STAFF có totalAmount |
| GET | `/api/admin/cinemas` | `H/adminCinemaRoutes.ts:56` | Phiên | A | — | — | — | — | 401/403/403/200 |
| POST | `/api/admin/cinemas` | `H/adminCinemaRoutes.ts:58` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/cinemas/:id` | `H/adminCinemaRoutes.ts:65` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| GET | `/api/admin/cinemas/:cinemaId/rooms` | `H/adminCinemaRoutes.ts:72` | Phiên | A | — | — | — | — | 401/403/403/200 |
| POST | `/api/admin/rooms` | `H/adminCinemaRoutes.ts:76` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/rooms/:id` | `H/adminCinemaRoutes.ts:83` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| GET | `/api/admin/cms/banners` | `H/adminCmsRoutes.ts:50` | Phiên | A | — | — | — | — | 401/403/403/200 |
| POST | `/api/admin/cms/banners` | `H/adminCmsRoutes.ts:51` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/cms/banners/:id` | `H/adminCmsRoutes.ts:59` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| DELETE | `/api/admin/cms/banners/:id` | `H/adminCmsRoutes.ts:67` | Phiên | A | 403 | 60/15 | — | Batch | 401/403/403/404 |
| GET | `/api/admin/cms/promotions` | `H/adminCmsRoutes.ts:73` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| POST | `/api/admin/cms/promotions` | `H/adminCmsRoutes.ts:74` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/cms/promotions/:id` | `H/adminCmsRoutes.ts:81` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| GET | `/api/admin/cms/articles` | `H/adminCmsRoutes.ts:89` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| POST | `/api/admin/cms/articles` | `H/adminCmsRoutes.ts:90` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/cms/articles/:id` | `H/adminCmsRoutes.ts:97` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| GET | `/api/admin/stats` | `H/adminDashboardRoutes.ts:8` | Phiên | A,S | — | — | — | — | 401/403/200/200 · STAFF chỉ nhận số đếm |
| GET | `/api/admin/movies` | `H/adminMovieRoutes.ts:61` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| POST | `/api/admin/movies` | `H/adminMovieRoutes.ts:75` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/movies/:id` | `H/adminMovieRoutes.ts:85` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/404 |
| GET | `/api/admin/orders` | `H/adminOrderRoutes.ts:57` | Phiên | A,S | — | — | Q | — | 401/403/200/200 |
| GET | `/api/admin/orders/export` | `H/adminOrderRoutes.ts:63` | Phiên | A | — | — | Q | Riêng | 401/403/403/200 · BOM, ≤ 2.000 |
| GET | `/api/admin/orders/:code` | `H/adminOrderRoutes.ts:96` | Phiên | A,S | — | — | P | — | 401/403/200/200 · STAFF thấy unitPrice |
| POST | `/api/admin/orders/:code/cancel` | `H/adminOrderRoutes.ts:103` | Phiên | A | 403 | 30/15 | B,P | Batch | 401/403/403/400 |
| POST | `/api/admin/orders/:code/refund` | `H/adminOrderRoutes.ts:112` | Phiên | A | 403 | 30/15 | B,P | Batch | 401/403/403/400 |
| GET | `/api/admin/payment-alerts` | `H/adminPaymentRoutes.ts:9` | Phiên | A,S | — | — | — | — | 401/403/200/200 · GET STAFF rút gọn |
| POST | `/api/admin/payment-alerts/:id/resolve` | `H/adminPaymentRoutes.ts:12` | Phiên | A | 403 | — | B | Tùy nhánh | 401/403/403/400 |
| GET | `/api/admin/revenue/summary` | `H/adminRevenueRoutes.ts:25` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| GET | `/api/admin/showtimes` | `H/adminShowtimeRoutes.ts:61` | Phiên | A,S | — | — | Q | — | 401/403/200/200 · GET STAFF ẩn giá |
| GET | `/api/admin/showtimes/overlaps` | `H/adminShowtimeRoutes.ts:67` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| POST | `/api/admin/showtimes/cleanup-overlaps` | `H/adminShowtimeRoutes.ts:78` | Phiên | A | 403 | 30/15 | B | Sau nếu dọn | 401/403/403/200 · Mặc định dryRun |
| POST | `/api/admin/showtimes/batch` | `H/adminShowtimeRoutes.ts:85` | Phiên | A | 403 | 30/15 | B | Sau | 401/403/403/400 · ≤ 100 suất |
| PATCH | `/api/admin/showtimes/:id/status` | `H/adminShowtimeRoutes.ts:93` | Phiên | A | 403 | 60/15 | B | Batch | 401/403/403/400 |
| GET | `/api/admin/users` | `H/adminUserRoutes.ts:41` | Phiên | A | — | — | Q | — | 401/403/403/200 |
| GET | `/api/admin/users/:id` | `H/adminUserRoutes.ts:50` | Phiên | A | — | — | — | — | 401/403/403/200 |
| PATCH | `/api/admin/users/:id/status` | `H/adminUserRoutes.ts:54` | Phiên | A | 403 | 40/15 | B | Batch | 401/403/403/400 |
| PATCH | `/api/admin/users/:id/role` | `H/adminUserRoutes.ts:61` | Phiên | A | 403 | 40/15 | B | Batch | 401/403/403/400 |
| POST | `/api/admin/users/:id/stars-adjust` | `H/adminUserRoutes.ts:68` | Phiên | A | 403 | 40/15 | B | Batch | 401/403/403/400 |

### 4.2. Các nhóm còn lại · 33 route

| Method | Path | File:Line | Auth | Role | CSRF | RateLimit | Zod (Body/Query/Param) | Audit Log? | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|
| POST | `/api/auth/register` | `H/auth.ts:32` | Mở | Tất cả | 403 | 5/15 | B | — | 400/400/400/400 |
| POST | `/api/auth/login` | `H/auth.ts:70` | Mở | Tất cả | 403 | 10/15 | B | — | 400/400/400/400 · IP và tài khoản |
| POST | `/api/auth/logout` | `H/auth.ts:91` | Mở | Tất cả | 403 | — | — | — | 200/200/200/200 |
| GET | `/api/auth/session` | `H/auth.ts:98` | Tùy chọn | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/auth/me` | `H/auth.ts:99` | Phiên | M,S,A | — | — | — | — | 401/200/200/200 |
| POST | `/api/auth/forgot-password` | `H/auth.ts:101` | Mở | Tất cả | 403 | 10/15 | B | — | 400/400/400/400 · IP và tài khoản, hợp lệ → 503 |
| GET | `/api/bookings/:code/status` | `H/bookingReadRoutes.ts:13` | Phiên | Chủ,A | — | — | — | — | 401/200/403/200 |
| GET | `/api/bookings/:code` | `H/bookingReadRoutes.ts:29` | Phiên | Chủ,A | — | — | — | — | 401/200/403/200 |
| POST | `/api/bookings/quote` | `H/bookingWriteRoutes.ts:61` | Phiên | M,S,A | 403 | — | B | — | 401/400/400/400 |
| POST | `/api/bookings` | `H/bookingWriteRoutes.ts:67` | Phiên | M,S,A | 403 | 15/15 | B | — | 401/400/400/400 |
| POST | `/api/bookings/:code/cancel` | `H/bookingWriteRoutes.ts:88` | Phiên | Chủ,A | 403 | — | — | — | 401/409/403/409 · ADMIN hủy hộ thiếu log |
| GET | `/api/movies` | `H/catalog.ts:13` | Mở | Tất cả | — | — | Q tab | — | 200/200/200/200 · q thủ công |
| GET | `/api/movies/:slug` | `H/catalog.ts:23` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/cinemas` | `H/catalog.ts:28` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/showtimes` | `H/catalog.ts:29` | Mở | Tất cả | — | — | Q | — | 200/200/200/200 |
| GET | `/api/combos` | `H/content.ts:7` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/banners` | `H/content.ts:8` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/promotions` | `H/content.ts:9` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/promotions/:slug` | `H/content.ts:10` | Mở | Tất cả | — | — | — | — | 404/404/404/404 |
| GET | `/api/articles` | `H/content.ts:15` | Mở | Tất cả | — | — | — | — | 200/200/200/200 · category thủ công |
| GET | `/api/articles/:slug` | `H/content.ts:20` | Mở | Tất cả | — | — | — | — | 404/404/404/404 |
| GET | `/api/geo` | `H/geo.ts:20` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/health` | `H/health.ts:6` | Mở | Tất cả | — | — | — | — | 200/200/200/200 |
| GET | `/api/member/tickets` | `H/member.ts:23` | Phiên | M,S,A | — | — | — | — | 401/200/200/200 · page/limit thủ công |
| GET | `/api/member/stars-history` | `H/member.ts:39` | Phiên | M,S,A | — | — | — | — | 401/200/200/200 |
| GET | `/api/member/stars` | `H/member.ts:45` | Phiên | M,S,A | — | — | — | — | 401/200/200/200 |
| POST | `/api/member/stars/redeem` | `H/member.ts:55` | Phiên | M,S,A | 403 | 10/15 | B | — | 401/400/400/400 |
| POST | `/api/member/change-password` | `H/member.ts:64` | Phiên | M,S,A | 403 | 5/15 | B | — | 401/400/400/400 |
| PATCH | `/api/member/profile` | `H/member.ts:78` | Phiên | M,S,A | 403 | — | B | — | 401/400/400/400 |
| GET | `/api/showtimes/:id/seats` | `H/seats.ts:30` | Tùy chọn | Tất cả | — | — | — | — | 404/404/404/404 |
| POST | `/api/showtimes/:id/seats/hold` | `H/seats.ts:41` | Phiên | M,S,A | 403 | 60/1 | B | — | 401/400/400/400 |
| DELETE | `/api/showtimes/:id/seats/hold` | `H/seats.ts:100` | Phiên | M,S,A | 403 | — | B | — | 401/400/400/400 |
| POST | `/api/webhooks/sepay` | `H/webhooks.ts:25` | API key | SePay | Miễn | — | B | Webhook | 401/401/401/401 · Không gửi khóa, giới hạn 32 KiB |

### 4.3. Đối chiếu tám nhóm kiểm soát

**1. Phân quyền và trường dữ liệu · FAIL.** Trong 49 route Admin, GUEST 49/49 trả 401, MEMBER 49/49 trả 403. STAFF 43/43 route chỉ ADMIN trả 403, gồm doanh thu, xuất CSV, hủy, hoàn, sửa catalog, quản lý user, CMS và hai loại log. `functions/api/middleware/auth.ts:40–51` trả FORBIDDEN khi sai role. Đơn ngoài sở hữu qua GET và POST cancel ở URL khách đều trả 403 FORBIDDEN cho STAFF. Chạy lại 6 route được phép với dữ liệu có giá trị, kiểm tra khóa lồng nhau và request ID.

| Route STAFF | Thực đo | Kiểm tra dữ liệu |
|---|---|---|
| stats | 200 | Chỉ KPI đếm, recentBookings rỗng. Không có doanh thu trong response. `H/adminDashboardRoutes.ts:8–20`. |
| orders | 200, 1 đơn | Không có tiền, giảm giá, QR, email, điện thoại. `R/adminOrderQueryRepository.ts:59–68`, A2:17–24. |
| orders/:code | 200, 1 đơn | Không có trường liên hệ trực tiếp, tổng, giảm giá hay QR. Có combos[].unitPrice = 10000. checkinNote giữ nguyên mẫu email giả trong phép đo riêng. `R/adminOrderDetailRepository.ts:40–46`. |
| showtimes | 200, 1 suất | Không có basePrice, vipPrice hay sweetboxPrice. `R/adminShowtimeListRepository.ts:43–61`, A3:58–61. |
| checkin | 200, 1 vé | Có totalAmount, không có qrToken trong phản hồi. QR thành công, audit_logs còn 0. Check-in tay của STAFF trả 403 MANUAL_CHECKIN_ADMIN_ONLY. `H/adminCheckinRoutes.ts:17–20,38–50`, `R/adminCheckinRepository.ts:17–36`. |
| payment-alerts | 200, 1 cảnh báo | Đã đặt dữ liệu mẫu OVERPAID_MATCHED có nội dung chuyển khoản. Không trả transferContent, amount, expectedAmount hay discrepancyAmount. `R/adminPaymentRepository.ts:20–32`. |

**2. Tài khoản bị khóa và thu hồi phiên · PASS trên fixture.** `H/auth.ts:70–82`, `functions/api/middleware/auth.ts:10–38`, `R/adminUserActionRepository.ts:36–52,66–73`. Khóa trả 200, số phiên 1 → 0. Đăng nhập đúng mật khẩu trả 403 ACCOUNT_DISABLED. A4:34–45 ghi nhận phiên đã bị xóa trả 401. Với phiên giả cấp lại cho tài khoản còn bị khóa, requireAuth trả 403 ACCOUNT_DISABLED và xóa phiên, optionalAuth trả 200 user=null và xóa phiên. Mở khóa, cấp lại phiên và đổi role 200, số phiên 1 → 0. DELETE và audit nằm trong batch đổi quyền hoặc khóa.

**3. Tự khóa và ADMIN cuối · FAIL khi cạnh tranh ở tầng repository.** Cả hai lệnh tự khóa và hạ vai trò cho 400 CANNOT_MODIFY_SELF_ACCESS. Kiểm tra 1 ADMIN đơn lẻ ở repo nhận 409 LAST_ADMIN_PROTECTED. Hai thao tác hạ quyền lẫn nhau qua Promise.allSettled cùng thành công, số ADMIN active 2 → 0. Trong phép thử khác qua Hono, hai thao tác khóa lẫn nhau trả 200/401 và còn 1 ADMIN. `R/adminUserActionRepository.ts:15–20,31–40,63–68` đọc COUNT trước batch. **NOT VERIFIED** lịch xen kẽ tương ứng qua D1 phân tán.

**4. Dữ liệu log · FAIL.** `R/auditLogRepository.ts:3,40–80` loại đủ 8 khóa trực tiếp password, password_hash, token, qrToken, secret, cookie, apikey, authorization. Mẫu IPv4/IPv6 qua helper có hậu tố /24 và /48. Nhánh depth > 5 trả lại đối tượng, marker sâu còn nguyên. Hai lý do điều chỉnh chứa email giả tồn tại trong after_json. Nhánh trừ điểm ghi thẳng, 1 dòng còn nguyên IPv6 mẫu tại `R/adminUserActionRepository.ts:98–101`. `R/webhookLogRepository.ts:46–64` chỉ ghi 10 trường thay cho toàn bộ payload, song eventId nhận cả chuỗi từ `functions/api/services/sepayPayload.ts:5–7`. Không có cơ sở chứng nhận mọi nội dung tự do sạch PII. Sự kiện 500 và thiếu tiền nộp trễ xem §6.

**5. CSV · PASS trong phạm vi 6 tiền tố và giới hạn yêu cầu.** `functions/api/lib/csvSafe.ts:1–14` đặt dấu nháy đơn trước ô, bao trong nháy kép, nhân đôi nháy kép bên trong. 6/6 phép đo trực tiếp với `=`, `+`, `-`, `@`, `\t`, `\r` đều có tiền tố an toàn. A2 có tên mẫu mở đầu bằng dấu bằng. Hono đo 2.000 dòng dữ liệu + header, BOM hex `efbbbf`, HTTP 200, `Cache-Control: private, no-store`, 1 ORDERS_EXPORTED. Thêm 1 dòng nhận 400 EXPORT_LIMIT_EXCEEDED. **NOT VERIFIED** hành vi sau nhập lại tại các phiên bản Excel khác nhau.

**6. URL và hiển thị CMS · PASS với mẫu yêu cầu.** `H/adminCmsRoutes.ts:12–22,51–65,74–87,90–103` kiểm tra media lúc tạo và cập nhật. 3 scheme bị cấm × 4 trường (ảnh banner, link banner, ảnh khuyến mãi, thumbnail bài) đều trả 400 INVALID_MEDIA_URL trên POST. Cả ba loại với đường dẫn nội bộ hợp lệ trả 201. Quét src chỉ có 1 điểm dangerouslySetInnerHTML tại `src/pages/MovieDetailPage.tsx:129` đi qua DOMPurify `src/shared/lib/sanitizeHtml.ts:4`. **NOT VERIFIED** mọi biến thể chuẩn hóa URL, mọi scheme trên PATCH hay hành vi của trình duyệt ngoài Chromium.

**7. CSRF, hạn mức, so sánh và truy vết · ĐẠT MỘT PHẦN.** `functions/api/middleware/csrf.ts:18–35` kiểm tra các method ghi, miễn đúng webhook SePay. 40/40 route còn lại, gồm 28/28 ghi Admin, trả 403 khi không có nguồn. PATCH user với Origin khác trả 403 CSRF_FORBIDDEN. Rate limit có trên 23/28 ghi Admin. Năm chỗ trống là tạo suất đơn, tạo/sửa voucher, check-in và resolve. Riêng GET export cũng không có hạn mức ứng dụng. `functions/api/lib/crypto.ts:26–29,71`, `functions/api/lib/qrSigner.ts:61`, `H/webhooks.ts:32` giữ so độ dài rồi dùng timingSafeEqual. Phép đo Node cung cấp crypto.timingSafeEqual tương thích cho adapter, E2E dùng Worker local. Không đo đặc tính thời gian. `functions/api/middleware/requestAudit.ts:6–23` tạo UUID và chỉ ghi mẫu route. Có X-Request-Id trên cả 6 phản hồi STAFF, webhook và 200/403/404 kiểm tra riêng.

**8. Header và robots · PASS local.** `public/_headers:1–16`, `functions/api/middleware/requestAudit.ts:10–17`, `public/robots.txt:1–12`. Chromium đọc /, /admin, /admin/dashboard, /api/health và /robots.txt đều 200. Ba URL Admin/API trong mẫu có X-Robots-Tag = noindex, nofollow. / không có thẻ cấm. API 403 và 404 ở Hono cũng có thẻ cấm. CSP hiện diện, geolocation=(self), cấu hình assets có script-src 'self', frame-ancestors 'none', object-src 'none'. Robots cấm / cho GPTBot, ClaudeBot, CCBot, Bytespider, Google-Extended, PerplexityBot và Meta-ExternalAgent. Nhóm * cấm /admin và /api/. **NOT VERIFIED** header do edge thực trả sau khi gắn domain. Robots không kiểm soát quyền truy cập.

### 4.4. Hợp đồng lỗi và giao diện

Quét AST toàn bộ functions/api tìm 188 biểu thức new ApiError. Hai biểu thức trong `T/catalog.test.ts:21,25` dựng lỗi client cho test, 1 lần khác chỉ xuất hiện trong regex ở dòng 12 khi đếm bằng văn bản. Phần server có **186** lần new ApiError, **84** mã literal phân biệt và **1** vị trí động tại `functions/api/lib/seatValidation.ts:12`. Lần theo mặc định và caller `H/bookingWriteRoutes.ts:37`, `H/seats.ts:74` thêm INVALID_SEAT_CODE và INVALID_SEAT. So với `src/shared/feedback/errorCatalog.ts:11` có 87 key, dư NETWORK_ERROR dành cho client. **86/86 có ánh xạ tiếng Việt, danh sách mã thiếu = ∅**. `src/shared/feedback/errorMapper.ts:24–35` xử lý riêng 429 và fallback HTTP. Phạm vi đối chiếu là mã lỗi thực của server. `T/catalog.test.ts:7–28` đã qua kiểm tra mapper với lỗi Zod và SQLite giả lập.

<details><summary>86 mã server và một vị trí nguồn cho từng mã</summary>

| Mã | Nguồn | Có key |
|---|---|---|
| `ACCOUNT_DISABLED` | `functions/api/middleware/auth.ts:26` | Có |
| `ACTIVE_PENDING_BOOKING` | `R/bookingLifecycleRepository.ts:51` | Có |
| `ADMIN_REASON_REQUIRED` | `R/adminShowtimeListRepository.ts:78` | Có |
| `ALREADY_CHECKED_IN` | `H/adminCheckinRoutes.ts:39` | Có |
| `ARTICLE_NOT_FOUND` | `R/adminCmsEditorialRepository.ts:110` | Có |
| `ARTICLE_SLUG_EXISTS` | `R/adminCmsEditorialRepository.ts:96` | Có |
| `BANNER_NOT_FOUND` | `R/adminCmsBannerRepository.ts:44` | Có |
| `BATCH_LIMIT_EXCEEDED` | `R/adminShowtimeBatchRepository.ts:33` | Có |
| `BOOKING_ALREADY_CHECKED_IN` | `R/adminOrderDetailRepository.ts:98` | Có |
| `BOOKING_NOT_FOUND` | `R/adminOrderDetailRepository.ts:29` | Có |
| `BOOKING_NOT_PAID` | `R/adminOrderDetailRepository.ts:97` | Có |
| `BOOKING_NOT_PENDING` | `R/adminOrderDetailRepository.ts:76` | Có |
| `CANNOT_MODIFY_SELF_ACCESS` | `R/adminUserActionRepository.ts:28` | Có |
| `CHECKIN_EXPIRED` | `H/adminCheckinRoutes.ts:37` | Có |
| `CHECKIN_TOO_EARLY` | `H/adminCheckinRoutes.ts:36` | Có |
| `CINEMA_HAS_ACTIVE_BOOKINGS` | `R/adminCinemaRepository.ts:65` | Có |
| `CINEMA_NOT_FOUND` | `R/adminCinemaRepository.ts:62` | Có |
| `CINEMA_SLUG_EXISTS` | `R/adminCinemaRepository.ts:48` | Có |
| `COMBO_NOT_FOUND` | `R/adminComboRepository.ts:51` | Có |
| `CSRF_FORBIDDEN` | `functions/api/middleware/csrf.ts:25` | Có |
| `DB_UNAVAILABLE` | `H/health.ts:11` | Có |
| `EMAIL_EXISTS` | `H/auth.ts:25` | Có |
| `EXPORT_LIMIT_EXCEEDED` | `R/adminOrderQueryRepository.ts:116` | Có |
| `FORBIDDEN` | `functions/api/middleware/auth.ts:48` | Có |
| `INSUFFICIENT_STARS` | `functions/api/lib/bookingPricing.ts:86` | Có |
| `INTERNAL_ERROR` | `functions/api/app.ts:57` | Có |
| `INVALID_CATEGORY` | `H/content.ts:17` | Có |
| `INVALID_COMBO` | `functions/api/lib/bookingPricing.ts:52` | Có |
| `INVALID_CREDENTIALS` | `H/auth.ts:79` | Có |
| `INVALID_CURRENT_PASSWORD` | `H/member.ts:71` | Có |
| `INVALID_DATE_RANGE` | `functions/api/lib/vnDateRange.ts:9` | Có |
| `INVALID_JSON` | `H/adminOrderRoutes.ts:50` | Có |
| `INVALID_MEDIA_URL` | `H/adminCmsRoutes.ts:16` | Có |
| `INVALID_QR` | `H/adminCheckinRoutes.ts:25` | Có |
| `INVALID_QUERY` | `H/adminAuditRoutes.ts:39` | Có |
| `INVALID_SEAT` | `H/seats.ts:74` | Có |
| `INVALID_SEAT_CODE` | `functions/api/lib/seatValidation.ts:7` | Có |
| `INVALID_SHOWTIME_DATE` | `H/adminRouteShared.ts:86` | Có |
| `INVALID_STARS_AMOUNT` | `functions/api/lib/bookingPricing.ts:79` | Có |
| `INVALID_SWEETBOX_PAIR` | `H/bookingWriteRoutes.ts:32` | Có |
| `INVALID_TAB` | `H/catalog.ts:20` | Có |
| `INVALID_VOUCHER` | `functions/api/lib/voucherPricing.ts:19` | Có |
| `INVALID_VOUCHER_DATES` | `H/adminRouteShared.ts:96` | Có |
| `INVALID_VOUCHER_VALUE` | `H/adminCatalogRoutes.ts:74` | Có |
| `LAST_ADMIN_PROTECTED` | `R/adminUserActionRepository.ts:20` | Có |
| `MANUAL_CHECKIN_ADMIN_ONLY` | `H/adminCheckinRoutes.ts:19` | Có |
| `MANUAL_CHECKIN_REASON_REQUIRED` | `H/adminCheckinRoutes.ts:30` | Có |
| `MOVIE_HAS_OPEN_SHOWTIMES` | `R/adminMovieRepository.ts:96` | Có |
| `MOVIE_NOT_FOUND` | `R/adminCatalogShowtimeRepository.ts:24` | Có |
| `MOVIE_NOT_SHOWING` | `R/bookingRepository.ts:25` | Có |
| `MOVIE_SLUG_EXISTS` | `R/adminMovieRepository.ts:79` | Có |
| `NOT_FOUND` | `functions/api/app.ts:54` | Có |
| `ORPHAN_SEAT` | `H/seats.ts:84` | Có |
| `PAYLOAD_TOO_LARGE` | `functions/api/services/sepayPayload.ts:16` | Có |
| `PAYMENT_ALERT_ALREADY_RESOLVED` | `R/adminPaymentRepository.ts:41` | Có |
| `PAYMENT_ALERT_NOT_FOUND` | `R/adminPaymentRepository.ts:39` | Có |
| `PAYMENT_ALERT_NOT_REFUNDABLE` | `R/adminPaymentRepository.ts:43` | Có |
| `PHONE_EXISTS` | `H/auth.ts:22` | Có |
| `PROMOTION_NOT_FOUND` | `R/adminCmsEditorialRepository.ts:52` | Có |
| `PROMOTION_SLUG_EXISTS` | `R/adminCmsEditorialRepository.ts:38` | Có |
| `QUERY_TOO_LONG` | `H/catalog.ts:15` | Có |
| `RATE_LIMITED` | `functions/api/lib/rateLimit.ts:29` | Có |
| `ROOM_CINEMA_MISMATCH` | `R/adminCatalogShowtimeRepository.ts:28` | Có |
| `ROOM_HAS_ACTIVE_BOOKINGS` | `R/adminCinemaRepository.ts:107` | Có |
| `ROOM_NOT_FOUND` | `R/adminCatalogShowtimeRepository.ts:27` | Có |
| `SEAT_HOLD_EXPIRED` | `R/bookingCreationRepository.ts:106` | Có |
| `SEAT_UNAVAILABLE` | `R/bookingCreationRepository.ts:103` | Có |
| `SERVER_MISCONFIGURED` | `H/adminCheckinRoutes.ts:23` | Có |
| `SHOWTIME_CLOSED` | `R/bookingRepository.ts:27` | Có |
| `SHOWTIME_CONFLICT` | `R/adminCatalogShowtimeRepository.ts:47` | Có |
| `SHOWTIME_HAS_ACTIVE_BOOKINGS` | `R/adminShowtimeListRepository.ts:85` | Có |
| `SHOWTIME_NOT_FOUND` | `R/adminShowtimeListRepository.ts:76` | Có |
| `TICKET_NOT_PAID` | `H/adminCheckinRoutes.ts:34` | Có |
| `UNAUTHORIZED` | `functions/api/lib/bookingPricing.ts:74` | Có |
| `UNSUPPORTED_PAYMENT_METHOD` | `H/bookingWriteRoutes.ts:72` | Có |
| `USER_NOT_FOUND` | `R/adminUserActionRepository.ts:11` | Có |
| `VALIDATION_ERROR` | `R/paymentRepository.ts:33` | Có |
| `VOUCHER_ALREADY_USED` | `R/bookingRepository.ts:73` | Có |
| `VOUCHER_EXHAUSTED` | `functions/api/lib/voucherPricing.ts:23` | Có |
| `VOUCHER_EXISTS` | `R/adminCatalogVoucherRepository.ts:77` | Có |
| `VOUCHER_EXPIRED` | `functions/api/lib/voucherPricing.ts:22` | Có |
| `VOUCHER_INACTIVE` | `functions/api/lib/voucherPricing.ts:20` | Có |
| `VOUCHER_MIN_ORDER` | `functions/api/lib/voucherPricing.ts:24` | Có |
| `VOUCHER_NOT_FOUND` | `R/adminCatalogVoucherRepository.ts:92` | Có |
| `VOUCHER_NOT_OWNED` | `H/bookingWriteRoutes.ts:44` | Có |
| `VOUCHER_NOT_STARTED` | `functions/api/lib/voucherPricing.ts:21` | Có |

</details>

**FAIL ở nơi hiển thị.** Sáu điểm đưa thông báo thô vào toast, gồm `U/AdminComboPanel.tsx:38,47` (2), `U/showtimes/AdminShowtimesView.tsx:29`, `U/showtimes/AdminShowtimeBatchModal.tsx:73`, `U/showtimes/AdminOverlapCleanupModal.tsx:24` và luồng export `U/orders/AdminOrdersView.tsx:47,54` (1). `H/adminRouteShared.ts:73–78` lấy thông báo đầu của Zod. Gọi tạo combo với body rỗng nhận 400 VALIDATION_ERROR có chuỗi tiếng Anh `Invalid input`. Hai GET CMS với limit=51 trả 500 INTERNAL_ERROR tại `H/adminCmsRoutes.ts:45–47,73,89`, trong khi orders/users trả 400 INVALID_QUERY. **NOT VERIFIED** đã hiện chuỗi tiếng Anh trực tiếp trên trình duyệt qua đủ 6 luồng hoặc lộ lỗi SQLite. `functions/api/app.ts:54–57` có xử lý lỗi chung.

<a id="s5"></a>
## 5. D1, kế hoạch truy vấn, giới hạn 100 bind và bất biến

### 5.1. Diễn tập migration

Node với node:sqlite, SQLite 3.50.4, `:memory:`, foreign_keys=ON, mỗi tệp SQL trong một giao dịch, đọc PRAGMA foreign_key_check trước COMMIT và sau khi hoàn tất hoặc rollback. Chạy tuần tự 0001–0017, trong đó 0014_pre_admin_hardening, 0015_admin_audit_and_webhook_logs, 0016_admin_catalog_lifecycle và 0017_admin_users_and_cms là bốn mốc cuối. Kịch bản nâng cấp thêm đơn PAID, ghế và bút toán sau 0014 trước khi áp dụng 0015.

| Kịch bản và điểm đo | Phim | Suất | Đơn | Ghế đơn | Stars | Vi phạm FK | Kết quả |
|---|---:|---:|---:|---:|---:|---:|---|
| Trắng sau 0001–0014 và sau 0015 | 24 | 6307 | 0 | 0 | 0 | 0 | Commit |
| Trắng sau 0016 | 24 | 0 | 0 | 0 | 0 | 0 | Commit, mất toàn bộ suất |
| Trắng sau 0017 | 24 | 0 | 0 | 0 | 0 | 0 | 17/17 commit, integrity_check = ok, foreign_key_check = [] |
| Có PAID sau 0015 | 24 | 6307 | 1 | 1 | 1 | 0 | 15/17 commit |
| Có PAID trong 0016 trước COMMIT | 24 | 0 | 1 | 0 | 1 | 1 | `FOREIGN KEY constraint failed` |
| Có PAID sau ROLLBACK 0016 | 24 | 6307 | 1 | 1 | 1 | 0 | integrity_check = ok, foreign_key_check = [] |

**FAIL cả hai kịch bản về yêu cầu nâng cấp an toàn.** `migrations/0016_admin_catalog_lifecycle.sql:3,40–41` hoãn kiểm tra ràng buộc, DROP bảng cha rồi đổi tên bảng mới. Hành động xóa dây chuyền vẫn chạy ở `migrations/0001_init_schema.sql:46,163`. Dòng bookings còn tham chiếu suất qua dòng 146 khiến commit của DB có đơn thất bại. Không tiếp tục 0017 trên DB sai phiên bản. **NOT VERIFIED** nâng cấp liên tục tới 0017 với dữ liệu PAID do chặn tại 0016. `T/sqliteD1.ts:21–26` và `T/fixture.ts:22–25` giải thích việc fixture có suất mới dù chuỗi migration làm mất seed. Hai D1 local hiện có 17 migration và 0 suất, cùng trạng thái cuối với DB trắng. Không kết luận lịch sử xóa trên các DB đó khi chưa có snapshot trước.

**Danh mục đầy đủ.** Cả hai trạng thái cuối có cùng 20 bảng ứng dụng. DB trắng ở 0017 có 71 index gồm 40 khai báo và 31 tự tạo. Bản nâng cấp rollback về 0015 có 67, gồm 36 khai báo và 31 tự tạo. Lấy cột thứ hai, bỏ cột cuối rồi cộng cột thứ ba để có danh sách chính xác ở 0015. Không tính bảng quản lý nội bộ Wrangler.

| Bảng | Toàn bộ index ở 0017 | Chỉ ở 0015 | Chỉ ở 0017 so với 0015 |
|---|---|---|---|
| `articles` | `idx_articles_cat_created`, `idx_articles_category`, `sqlite_autoindex_articles_1`, `sqlite_autoindex_articles_2` | — | `idx_articles_cat_created` |
| `audit_logs` | `idx_audit_logs_actor`, `idx_audit_logs_created`, `idx_audit_logs_target`, `sqlite_autoindex_audit_logs_1` | — | — |
| `auth_rate_limits` | `idx_auth_rate_limits_reset_at`, `sqlite_autoindex_auth_rate_limits_1` | — | — |
| `banners` | `idx_banners_active_order`, `sqlite_autoindex_banners_1` | — | `idx_banners_active_order` |
| `booking_combos` | `idx_booking_combos_booking_id`, `sqlite_autoindex_booking_combos_1` | — | — |
| `booking_seats` | `idx_booking_seats_booking_id`, `idx_booking_seats_showtime`, `sqlite_autoindex_booking_seats_1`, `sqlite_autoindex_booking_seats_2` | — | — |
| `bookings` | `idx_bookings_checkin`, `idx_bookings_created_at`, `idx_bookings_paid_tx`, `idx_bookings_status_created_at`, `idx_bookings_status_exp`, `idx_bookings_user`, `idx_bookings_user_status_exp`, `idx_bookings_voucher_pending`, `sqlite_autoindex_bookings_1`, `sqlite_autoindex_bookings_2` | — | — |
| `cinemas` | `idx_cinemas_region`, `sqlite_autoindex_cinemas_1`, `sqlite_autoindex_cinemas_2` | — | — |
| `combos` | `sqlite_autoindex_combos_1` | — | — |
| `movies` | `idx_movies_status`, `idx_movies_status_featured`, `sqlite_autoindex_movies_1`, `sqlite_autoindex_movies_2` | — | `idx_movies_status_featured` |
| `payment_transactions` | `idx_payment_transactions_status`, `idx_payment_tx_status_created`, `sqlite_autoindex_payment_transactions_1`, `sqlite_autoindex_payment_transactions_2` | — | — |
| `promotions` | `idx_promotions_active`, `sqlite_autoindex_promotions_1`, `sqlite_autoindex_promotions_2` | — | — |
| `rooms` | `idx_rooms_cinema`, `sqlite_autoindex_rooms_1` | — | — |
| `seat_holds` | `idx_seat_holds_expires_at`, `idx_seat_holds_showtime_exp`, `idx_seat_holds_token`, `sqlite_autoindex_seat_holds_1`, `sqlite_autoindex_seat_holds_2` | — | — |
| `sessions` | `idx_sessions_expires_at`, `sqlite_autoindex_sessions_1`, `sqlite_autoindex_sessions_2` | — | — |
| `showtimes` | `idx_showtimes_lookup`, `idx_showtimes_room_slot`, `idx_showtimes_room_status_date`, `idx_showtimes_status_date_time`, `sqlite_autoindex_showtimes_1` | — | `idx_showtimes_room_status_date` |
| `stars_ledger` | `idx_stars_ledger_user_created`, `sqlite_autoindex_stars_ledger_1`, `sqlite_autoindex_stars_ledger_2` | `idx_stars_ledger_booking_type`, `idx_stars_ledger_user_exp` | `idx_stars_ledger_user_created` |
| `users` | `idx_users_phone_unique`, `idx_users_role_active_created`, `sqlite_autoindex_users_1`, `sqlite_autoindex_users_2` | — | `idx_users_role_active_created` |
| `vouchers` | `idx_vouchers_owner`, `sqlite_autoindex_vouchers_1` | — | — |
| `webhook_logs` | `idx_webhook_logs_outcome`, `idx_webhook_logs_received`, `idx_webhook_logs_tx`, `sqlite_autoindex_webhook_logs_1` | — | — |

`0017_admin_users_and_cms.sql:18–26` dựng lại stars_ledger và chỉ tạo lại index theo user, created_at. Hai index từ `0009_performance_indexes.sql:2–3` và `0014_pre_admin_hardening.sql:15` biến mất. Khóa tự tạo theo idempotency_key vẫn tồn tại.

### 5.2. Diễn giải 68 EXPLAIN QUERY PLAN trên schema gốc

Gắn bộ ghi trong RAM tại db.prepare/bind của adapter trước khi gọi 20 biến thể GET Admin. Chạy EXPLAIN QUERY PLAN với cùng câu SELECT và cùng giá trị bind trước khi cho truy vấn gốc chạy. Bỏ truy vấn phiên và balance nền ở các route không liên quan, giữ cả truy vấn phụ khi đọc chi tiết user. Không lưu giá trị bind. Tất cả 20 trả 200. Đây là kế hoạch trên mẫu nhỏ, chưa chạy đo p95 hoặc rows_read với tải D1 thật. Mỗi số Q trỏ tới nguyên văn ở cuối mục.

| Mã | Nhánh đã chạy | Dấu hiệu và đánh giá |
|---|---|---|
| Q00–03 | Audit action ORDERS_EXPORTED + targetType order_export, webhook outcome MATCHED | Q01 dùng idx_audit_logs_target theo target_type rồi TEMP ORDER BY. Q03 dùng idx_webhook_logs_outcome và TEMP cho khóa cuối id. Cần index khớp cả lọc và thứ tự. |
| Q04–07 | adminStats, chuỗi 7 ngày +7 | Q04 SCAN bookings toàn bộ cho KPI. Q05 SCAN CONSTANT ROW là hằng, không đọc cả bảng. Q06 dùng index status rồi TEMP GROUP BY ngày. Q07 SCAN theo idx_bookings_created_at với LIMIT 10, chi phí khác quét toàn bộ. Tách KPI tích lũy và giới hạn ngày theo UTC. |
| Q08–11 | Đơn PAID, count, KPI, danh sách và ghế | Q10 dùng idx_bookings_status_created_at. Q09 SCAN b vì bỏ trạng thái khi tính các chip. Cache ngắn hoặc duy trì bộ đếm thay vì tính lại trên mỗi trang. |
| Q12–19 | Mã GLX đủ 6 ký tự, điện thoại chính xác | Mã dùng index duy nhất. Điện thoại qua idx_users_phone_unique và idx_bookings_user. Q18 cần TEMP cho khóa cuối id. |
| Q20–22 | Ngày VN 31/12/2026–02/01/2027, page 2 | Range SEARCH theo created_at, Q22 TEMP cho id. OFFSET sâu tăng lượng duyệt. Dùng cặp created_at, id làm con trỏ khi mở rộng. |
| Q23–27 | Chi tiết đơn, ghế, combo, giao dịch, ledger | Q26 SCAN payment_transactions, Q27 SCAN stars_ledger, cả hai TEMP ORDER BY chỉ để lấy một đơn. Ưu tiên index booking_id + created_at. |
| Q28–29 | Export không lọc | Q28 SCAN index thời gian với LIMIT 2001, TEMP cho id. Q29 tìm ghế theo nhóm ID. Không để hiểu nhầm giới hạn 2.000 là giới hạn số dòng planner phải đọc. |
| Q30–35 | 31/12/2026–03/01/2027, tổng thu, ngày VN, rạp, phim | Q30 có 3 truy vấn con theo từng đơn, lọc chủ yếu qua status. Q31 dùng status + created_at. Q32–35 TEMP GROUP BY, Q34–35 thêm TEMP ORDER BY và truy vấn con. Cân nhắc index biểu thức ngày thanh toán và bảng tổng hợp theo ngày. |
| Q36–38 | Phim showing, isFeatured=false | Q37 SCAN covering index KPI toàn danh mục, Q38 lọc đúng idx_movies_status_featured nhưng TEMP cho id. Ưu tiên thấp hơn giao dịch. |
| Q39–41 | Phòng + OPEN + ngày và scan toàn lịch | Q40 chọn idx_showtimes_room_slot, 2 subquery đếm ghế. Q41 dùng idx_showtimes_status_date_time, truy vấn con kiểm tra từng suất qua idx_bookings_status_exp rồi TEMP sắp theo phòng/giờ. Cần index showtime_id trước status, phân vùng quét theo phòng có xét qua ngày. |
| Q42–50 | MEMBER + ACTIVE, email, SĐT | Q43/46/49 SCAN covering index tính KPI toàn bộ. Q44 lọc đúng role + active. Q45 và Q47 SCAN u vì OR và LIKE chứa % ở đầu. Q47 thêm TEMP và 3 truy vấn con. Q50 dùng unique phone. Tách exact email chuẩn hóa và prefix. Với tìm giữa chuỗi cần thử FTS phù hợp thay vì chỉ thêm index B-tree thông thường. |
| Q51–62 | Chi tiết user | Q56 SCAN CONSTANT ROW. Q58 và Q59 TEMP cho phần cuối sắp xếp đơn/điểm. Q59 đọc lịch sử rồi mới cắt trong JS. Đưa LIMIT và phân trang xuống SQL, dùng khóa ổn định. |
| Q63–67 | Tất cả banner, khuyến mãi active, bài blog active | Q63 SCAN banners + TEMP vì không lọc is_active. Q65 TEMP cho name. Q67 dùng idx_articles_cat_created. Có thể dùng banners(sort_order,id) và promotions(is_active,name) nếu danh mục lớn. |

**Tổng hợp** · 13/68 kế hoạch có SCAN bảng hoặc index, trong đó 7 quét bảng không ghi USING INDEX (Q04, Q09, Q26, Q27, Q45, Q47, Q63). Hai SCAN CONSTANT ROW được loại riêng. 19/68 kế hoạch có 21 thao tác TEMP B-TREE. 9/68 có CORRELATED SCALAR SUBQUERY. Các nhóm có giao nhau. Chi phí đọc thực còn phụ thuộc độ chọn lọc, LIMIT và phân bố dữ liệu.

### 5.3. Đối chứng index trong RAM

Trên một DB RAM độc lập, tạo đồng thời 11 index ứng viên và chạy lại 20 GET, 20/20 HTTP 200, cùng 68 câu SQL. Kết quả giảm từ 13 → 11 kế hoạch SCAN bảng/index, 7 → 5 quét bảng không nêu index và 19 → 10 kế hoạch cần TEMP (21 → 12 thao tác). Không thay đổi schema D1 local, remote hay file migration. Tên trial chỉ dùng cho thí nghiệm.

| Tên thử | Cột theo đúng thứ tự | Kế hoạch thực sự chọn |
|---|---|---|
| trial_0 | `audit_logs(action, target_type, created_at DESC, id DESC)` | Q00, Q01 |
| trial_1 | `webhook_logs(outcome, received_at DESC, id DESC)` | Q02, Q03 |
| trial_2 | `payment_transactions(booking_id, created_at DESC)` | Q26 |
| trial_3 | `stars_ledger(booking_id, created_at DESC)` | Q27 |
| trial_4 | `stars_ledger(booking_id, type)` | Không được chọn trong 68 kế hoạch |
| trial_5 | `stars_ledger(user_id, expires_at)` | Q44, Q47, Q50, Q52, Q55, Q56 |
| trial_6 | `bookings(user_id, created_at DESC, id DESC)` | Q18, Q58 |
| trial_7 | `bookings(created_at DESC, id DESC)` | Q20, Q21, Q22, Q28 |
| trial_8 | `bookings(status, COALESCE(paid_at, created_at))` | Q06, Q08, Q30, Q32, Q34, Q35, Q44, Q47, Q50, Q53, Q57 |
| trial_9 | `bookings(showtime_id, status, expires_at)` | Q41 |
| trial_10 | `showtimes(status, room_id, show_date, show_time, id)` | Q39, Q41 |

Ưu tiên thử nghiệm tiếp trial_2, trial_3 và trial_9 cho bảng tăng trưởng lớn. Q41 chuyển sang tra bookings theo showtime_id và bỏ sort. Q28 vẫn duyệt index do không có điều kiện lọc. trial_8 giúp Q30/32/34/35 nhưng Q44/47/50 cũng chuyển từ tra theo user_id sang lọc status và thời gian. Phải đo lại với nhiều user, xem xét index riêng bắt đầu bằng user_id cho báo cáo từng người. trial_4 không được chọn trong tập đọc này, cần đo riêng luồng hoàn điểm theo booking_id và type. Không áp dụng hàng loạt khi chưa đánh giá chi phí ghi, dung lượng và phân bố dữ liệu thật.

<details><summary>12 kế hoạch đối chứng sau khi thêm index trong RAM</summary>

```text
Sau thử nghiệm · Q01
10 | 0 | 61 | SEARCH audit_logs USING INDEX trial_0 (action=? AND target_type=?)

Sau thử nghiệm · Q03
10 | 0 | 62 | SEARCH webhook_logs USING INDEX trial_1 (outcome=?)

Sau thử nghiệm · Q18
27 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
34 | 0 | 62 | SEARCH b USING INDEX trial_6 (user_id=?)
40 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
45 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
50 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
55 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)

Sau thử nghiệm · Q22
20 | 0 | 163 | SEARCH b USING INDEX trial_7 (created_at>? AND created_at<?)
30 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
35 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
40 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
45 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
50 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Sau thử nghiệm · Q26
4 | 0 | 62 | SEARCH payment_transactions USING INDEX trial_2 (booking_id=?)

Sau thử nghiệm · Q27
4 | 0 | 62 | SEARCH stars_ledger USING INDEX trial_3 (booking_id=?)

Sau thử nghiệm · Q28
15 | 0 | 223 | SCAN b USING INDEX trial_7
18 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
23 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
28 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
33 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
38 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN

Sau thử nghiệm · Q30
5 | 0 | 59 | SEARCH b USING INDEX trial_8 (status=? AND <expr>>? AND <expr><?)
28 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?)
47 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
52 | 47 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
70 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
76 | 70 | 62 | SEARCH bs USING INDEX idx_booking_seats_booking_id (booking_id=?)
98 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
104 | 98 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)

Sau thử nghiệm · Q41
10 | 0 | 62 | SEARCH s USING INDEX trial_10 (status=?)
15 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
20 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
25 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
38 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
43 | 38 | 54 | SEARCH b USING COVERING INDEX trial_9 (showtime_id=?)

Sau thử nghiệm · Q44
10 | 0 | 61 | SEARCH u USING INDEX idx_users_role_active_created (role=? AND is_active=?)
29 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
35 | 29 | 62 | SEARCH sl USING INDEX trial_5 (user_id=?)
59 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
65 | 59 | 49 | SEARCH b USING INDEX trial_8 (status=? AND <expr>>? AND <expr><?)
88 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
93 | 88 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)

Sau thử nghiệm · Q47
9 | 0 | 216 | SCAN u
37 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
43 | 37 | 62 | SEARCH sl USING INDEX trial_5 (user_id=?)
67 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
73 | 67 | 49 | SEARCH b USING INDEX trial_8 (status=? AND <expr>>? AND <expr><?)
96 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
101 | 96 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)
116 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Sau thử nghiệm · Q58
18 | 0 | 62 | SEARCH b USING INDEX trial_6 (user_id=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
35 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
40 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?) LEFT-JOIN
```

</details>

### 5.4. Trần 100 tham số mỗi statement

Kiểm kê 94 tệp TS backend sản phẩm, 36 vị trí gọi .batch, 78 .bind, 128 lời gọi queryAll/queryFirst và 41 chỗ trải tham số được rà. Đối chiếu các IN động với giới hạn từ route hoặc chia lô ở repository. `T/sqliteD1.ts:6–9` chủ động từ chối trên 100 tham số. **Không phát hiện đường gọi hiện hành nào vượt 100 bind mỗi câu khi số dòng tăng. Lớn nhất thực đo là 50.** Cận ở bảng là số bind mỗi câu, tách khỏi tổng số câu mỗi lần xử lý.

| Nhóm và vị trí | Cận và bằng chứng |
|---|---|
| Audit/webhook · `R/auditLogRepository.ts:72–111`, `R/webhookLogRepository.ts:46–94` | 3 bộ lọc đơn + 3 tìm + 2 phân trang = 8 cho audit. Webhook 1 + 4 + 2 = 7. Mỗi INSERT log thông thường 10. |
| Đơn và CSV · `R/adminOrderQueryRepository.ts:19–39,46–52,81–118` | Tối đa 7 điều kiện bind, thêm LIMIT/OFFSET là 9. Export dùng LIMIT 2001 cố định. Ghế chia 45 ID. Thử 2.000 đơn, cả list limit=50 và export đều 200, đỉnh mỗi câu 45. |
| Hủy/hoàn/resolve · `R/adminOrderDetailRepository.ts:78–116`, `R/adminPaymentRepository.ts:54–104` | Batch câu cố định theo một đơn hoặc giao dịch, mỗi câu ≤10 kể cả audit. ALERT_STATUSES là danh sách literal cố định, không sinh tham số theo số đơn. |
| Doanh thu · `R/adminRevenueRepository.ts:17–23,29–95` | 2 mốc UTC, thêm cinemaId là 3. Chuỗi ngày được tạo trong JS. |
| Phim, phòng, rạp, voucher, combo · `R/adminMovieRepository.ts:23–48,73–78,110–115`, `R/adminCinemaRepository.ts:42–45,68–72,89–94,109–114`, `R/adminCatalogVoucherRepository.ts:26–46,64–74,96–103`, `R/adminComboRepository.ts:31–35,59–65` | List phim ≤6, voucher ≤4. Ghi từng đối tượng với tập cột cố định và audit riêng trong batch, không nối tập ID theo kích thước catalog. |
| Lịch · `R/adminCatalogShowtimeRepository.ts:31–45`, `R/adminShowtimeListRepository.ts:19–51`, `R/adminShowtimeBatchRepository.ts:30–34,81–94` | Tạo đơn 12, list tối đa 6 lọc + 2 trang. Tạo lô 100 có 100 INSERT × 10 bind mỗi câu, chia 40/40/20. Đo 201, đỉnh 10 bind, 109 lượt bind tính cả truy vấn phụ. |
| Overlap · `R/adminShowtimeOverlapRepository.ts:22–41,100–113` | Lọc ≤3. UPDATE dùng 45 ID và NOT EXISTS không thêm bind. 5.124 ID cần 114 UPDATE riêng, kể cả lô cuối 39. |
| User và CMS · `R/adminUserQueryRepository.ts:18–58,90–101`, `R/adminUserActionRepository.ts:88–117`, `R/adminCmsEditorialRepository.ts:6–16,54–62,68–79,113–118` | User list ≤8 kể cả khoảng năm, tìm kiếm, role và trang. is_active là literal. Admin detail 20 ID thực đo. Trừ điểm ghi 8 bind có điều kiện. CMS phân trang theo bộ trường cố định. |
| Member · `H/member.ts:23–35`, `R/memberRepository.ts:49–77` | Hai IN riêng cho ghế và combo, mỗi câu tối đa 50 ID. Thử limit 50 trả 200, đỉnh 50 ngay cả khi có 2.000 đơn. |
| Giữ ghế, đặt vé, settlement, cron · `H/seats.ts:17–22`, `R/seatHoldMutationRepository.ts:10–18,30–44`, `R/bookingCreationRepository.ts:21–55,65–90`, `functions/api/services/sepayPaymentService.ts:33–37,57–88`, `R/seatHoldCleanupRepository.ts:9–20,33–39` | Giữ ghế 1 suất + 8 ghế = 9. Đặt vé 19 ở INSERT cha, câu con tách riêng. Settlement tối đa 10, cron dùng json_each(?) hoặc subquery giới hạn thay vì trải cả danh sách. |

**Rủi ro riêng theo invocation.** Không cộng 40 × 10 thành 400 bind của một statement. Đo list đơn 50, export 2.000, vé thành viên 50 và chi tiết user lần lượt có 8/50/7/12 lần gọi bind qua adapter. Chúng không tương đương số lượt tính phí D1. **NOT VERIFIED** hạn mức query, CPU, rows_read, memory và thời gian Worker theo gói Cloudflare thực tế. Cần phân trang các danh sách chưa chặn và tách công việc dọn có checkpoint.

### 5.5. Mười bất biến

Tám điều kiện đầu theo `docs/qa-audit/PRE_ADMIN_PRODUCTION_AUDIT.md:64–72`. Mỗi số là lượng vi phạm của truy vấn bên dưới. D1 mặc định có 0 users, 0 bookings, 0 showtimes và 0 ledger. Dùng thêm đơn PAID có một ghế, QR, giao dịch MATCHED, combo và EARN trong RAM. Cột cuối kế thừa trạng thái sau hoàn, sau đó thêm điều chỉnh điểm có lý do chứa email giả, giả lập hết hạn và hạ quota xuống dưới mức đã dùng.

| ID | Điều kiện lỗi | D1 local | RAM PAID | Sau hoàn | Ca âm |
|---|---|---:|---:|---:|---:|
| I1 | PAID thiếu ghế | 0 | 0 | 0 | 0 |
| I2 | CANCELLED/EXPIRED/REFUNDED còn ghế | 0 | 0 | 0 | 0 |
| I3 | Nhóm ghế trùng cùng suất trên PAID/PENDING | 0 | 0 | 0 | 0 |
| I4 | Số dư Stars còn hạn trừ giữ chỗ đang chờ âm | 0 | 0 | 0 | 1 |
| I5 | used_count > max_usage khi trần > 0 | 0 | 0 | 0 | 1 |
| I6 | PAID thiếu QR hoặc thanh toán đã khớp | 0 | 0 | 0 | 0 |
| I7 | Suất và phòng khác rạp | 0 | 0 | 0 | 0 |
| I8 | Trùng phòng, ngày, giờ bắt đầu | 0 | 0 | 0 | 0 |
| I9 | EARN/REDEEM có booking_id nhưng trạng thái hiện tại khác PAID | 0 | 0 | 1 | 1 |
| I10 | Dòng log có chỉ dấu trường bí mật hoặc PII theo SQL dưới bảng | 0 | 0 | 0 | 1 |

- **I1–I8** cùng bằng 0 với mẫu hợp lệ. I4 và I5 có phản ví dụ khi hết hạn và sửa voucher. I8 chỉ phát hiện trùng thời điểm bắt đầu, không phát hiện hai suất lệch 5 phút.
- **I9 FAIL theo điều kiện nguyên văn** sau khi hoàn 200. 1 EARN lịch sử còn trên đơn REFUNDED, đi kèm 1 bút toán REFUND đảo điểm. Không có bằng chứng từ kết quả này rằng điểm đã được cộng hai lần. Nên duy trì lịch sử, tách quy tắc “chưa bao giờ PAID” khỏi “đã PAID rồi hoàn”, kiểm tra tổng EARN + REFUND và chính sách trả REDEEM riêng. Không tính điểm tặng hoặc đổi voucher không liên kết đơn.
- **I10 FAIL.** Chỉ báo văn bản có thể nhận nhầm chuỗi số hoặc bỏ sót PII. Ngoài phép đếm dưới bảng, thử riêng eventId là địa chỉ giả, HTTP webhook 200 và 1 dòng webhook_logs giữ nguyên dấu hiệu email. Kiểm tra riêng nhánh trừ điểm thấy 1 IP IPv6 chưa rút gọn. Không ghi dữ liệu nhận diện vào báo cáo. **NOT VERIFIED** khả năng bao quát mọi PII trong văn bản tự do.

<details><summary>SQL đã chạy để đếm I1–I10</summary>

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
 (SELECT count(*) FROM stars_ledger l LEFT JOIN bookings b ON b.id=l.booking_id WHERE l.booking_id IS NOT NULL AND type IN ('EARN','REDEEM') AND coalesce(b.status,'')<>'PAID') i9,
 (SELECT count(*) FROM (SELECT coalesce(before_json,'')||coalesce(after_json,'')||coalesce(ip_prefix,'') v FROM audit_logs UNION ALL SELECT coalesce(event_id,'')||coalesce(transaction_id,'')||coalesce(error_code,'') FROM webhook_logs) WHERE v LIKE '%@%' OR v GLOB '*0[1-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]*' OR lower(v) LIKE '%token%' OR lower(v) LIKE '%password%' OR lower(v) LIKE '%secret%' OR lower(v) LIKE '%cookie%' OR lower(v) LIKE '%apikey%') i10
```

</details>

### 5.6. Diễn tập lịch mẫu và cạnh tranh

Sao chép riêng lịch, thời lượng phim từ DB RAM ở 0015 sang fixture RAM có schema mới. Loại dữ liệu giao dịch của fixture khi thử lịch mẫu. Tính giờ bắt đầu bằng unixepoch, LEAD theo phòng và thứ tự show_date, show_time. So sánh chênh lệch dương nhỏ hơn (duration + 15) × 60. `R/adminShowtimeOverlapRepository.ts:49–82` so với suất được giữ gần nhất, bỏ qua ứng viên sẽ hủy. Hai cách đếm trả lời hai câu hỏi khác nhau.

| Bước | Kết quả đo |
|---|---|
| Trước dọn | 6.307 OPEN, 6.271 cặp kế tiếp trong cùng phòng, **5.496 cặp giao nhau**. |
| dryRun=true | totalOverlapPairs=5124, cleanableCount=5124, protectedCount=0, cleanedCount=0. |
| dryRun=false trong RAM | cleanedCount=5124, protectedCount=0. Cập nhật trạng thái CANCELLED, không xóa dòng. |
| Sau dọn | 1.183 OPEN, 1.147 cặp kế tiếp, 0 giao nhau trong phép đếm này. |
| Fixture có PAID ở suất sau | 1 cặp, protectedCount=1, mẫu keepId=conflictId. Dọn được 0, còn cả 2 OPEN. Dữ liệu mẫu không có vé không đủ chứng minh mọi lịch đã bán đều xử lý đúng. |

Đo biên bằng đường tạo đơn, phim 121 phút bắt đầu 23:00 trả 201, ngày kế 01:15 trả 409, 01:16 trả 201. Hai lô gọi trực tiếp repository đồng thời ở 12:00 và 12:05 cùng thành công, còn 2 suất OPEN. Thử lỗi có kiểm soát bằng TEMP TRIGGER từ chối INSERT đầu tiên của nhóm thứ hai trong lô 100, Hono trả 500 INTERNAL_ERROR, còn **40 suất đã ghi và 0 log SHOWTIMES_BATCH_CREATED mới**. Mọi phép thử dọn, lỗi và cạnh tranh ở đây chỉ chạy trên DB RAM. **Không dùng 5.496 làm chỉ tiêu hủy trên remote.**

### 5.7. Kế hoạch truy vấn gốc

Mỗi khối ghi nhãn, số tham số, câu lệnh đã thu với khoảng trắng SQL chuẩn hóa rồi kết quả SQLite theo cột `id | parent | notused | detail`. Trường detail giữ nguyên. A = audit, W = webhook, K = stats, O = orders, R = revenue, M = movies, S = showtimes, X = overlaps, U = users, B/P/C = banner/promotion/article. Dấu ? giữ nguyên để không in dữ liệu đầu vào.

<details><summary>Q00–Q07 · Phase 1 · Audit, webhook, KPI</summary>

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

<details><summary>Q08–Q29 · Phase 2 · Đơn, chi tiết, CSV</summary>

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
3 | 0 | 216 | SCAN payment_transactions
18 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q27 · O details · bind=1
EXPLAIN QUERY PLAN SELECT id, delta, type, created_at FROM stars_ledger WHERE booking_id = ? ORDER BY created_at DESC
3 | 0 | 216 | SCAN stars_ledger
14 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q28 · O CSV · bind=0
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, m.name AS movie_name, c.name AS cinema_name, r.name AS room_name, s.show_date, s.show_time, s.format, b.seat_snapshot, b.checked_in_at, b.created_at, b.paid_at, b.total_amount, b.voucher_code, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id INNER JOIN rooms r ON r.id = s.room_id LEFT JOIN users u ON u.id = b.user_id ORDER BY b.created_at DESC, b.id DESC LIMIT 2001
15 | 0 | 223 | SCAN b USING INDEX idx_bookings_created_at
18 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
23 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
28 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
33 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
38 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?) LEFT-JOIN
97 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q29 · O CSV · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)
```

</details>

<details><summary>Q30–Q35 · Phase 2 · Doanh thu</summary>

```text
Q30 · R · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS paid_tickets, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bs.price), 0) FROM booking_seats bs WHERE bs.booking_id = b.id) ELSE 0 END), 0) AS ticket_sub, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN (SELECT COALESCE(SUM(bc.quantity * bc.unit_price), 0) FROM booking_combos bc WHERE bc.booking_id = b.id) ELSE 0 END), 0) AS combo_sub, COALESCE(SUM(CASE WHEN b.status = 'REFUNDED' THEN b.total_amount ELSE 0 END), 0) AS refunded_amt, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.voucher_discount ELSE 0 END), 0) AS voucher_disc, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.stars_discount ELSE 0 END), 0) AS stars_disc FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id WHERE b.status IN ('PAID', 'REFUNDED') AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?
5 | 0 | 71 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
32 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?)
51 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
56 | 51 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
74 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
80 | 74 | 62 | SEARCH bs USING INDEX idx_booking_seats_booking_id (booking_id=?)
102 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
108 | 102 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)

Q31 · R · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(p.amount), 0) AS actual_received, COALESCE(SUM(CASE WHEN p.status = 'OVERPAID_MATCHED' THEN p.discrepancy_amount ELSE 0 END), 0) AS overpaid_diff FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN showtimes s ON s.id = b.showtime_id WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED') AND p.created_at >= ? AND p.created_at < ?
7 | 0 | 59 | SEARCH p USING INDEX idx_payment_tx_status_created (status=? AND created_at>? AND created_at<?)
31 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
39 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?) LEFT-JOIN

Q32 · R · bind=2
EXPLAIN QUERY PLAN SELECT date(COALESCE(b.paid_at, b.created_at), '+7 hours') AS vn_date, COALESCE(SUM(CASE WHEN b.status = 'PAID' THEN b.total_amount ELSE 0 END), 0) AS gross_paid, SUM(CASE WHEN b.status = 'PAID' THEN 1 ELSE 0 END) AS paid_orders, SUM(CASE WHEN b.status = 'REFUNDED' THEN 1 ELSE 0 END) AS refunded_orders FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id WHERE b.status IN ('PAID', 'REFUNDED') AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? GROUP BY vn_date
8 | 0 | 71 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
35 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?)
39 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY

Q33 · R · bind=2
EXPLAIN QUERY PLAN SELECT date(p.created_at, '+7 hours') AS vn_date, COALESCE(SUM(p.amount), 0) AS actual_received FROM payment_transactions p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN showtimes s ON s.id = b.showtime_id WHERE p.status IN ('MATCHED', 'OVERPAID_MATCHED') AND p.created_at >= ? AND p.created_at < ? GROUP BY vn_date
10 | 0 | 59 | SEARCH p USING INDEX idx_payment_tx_status_created (status=? AND created_at>? AND created_at<?)
34 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
42 | 0 | 44 | SEARCH s USING COVERING INDEX sqlite_autoindex_showtimes_1 (id=?) LEFT-JOIN
49 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY

Q34 · R · bind=2
EXPLAIN QUERY PLAN SELECT s.cinema_id, c.name AS cinema_name, COALESCE(SUM(b.total_amount), 0) AS revenue, COUNT(*) AS orders_count, COALESCE(SUM((SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = b.id)), 0) AS tickets_count FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN cinemas c ON c.id = s.cinema_id WHERE b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ? GROUP BY s.cinema_id, c.name ORDER BY revenue DESC
12 | 0 | 61 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
35 | 0 | 0 | USE TEMP B-TREE FOR GROUP BY
58 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
63 | 58 | 54 | SEARCH bs USING COVERING INDEX idx_booking_seats_booking_id (booking_id=?)
104 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q35 · R · bind=2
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

<details><summary>Q36–Q41 · Phase 3 · Phim, suất, overlap</summary>

```text
Q36 · M · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM movies m WHERE m.status = ? AND m.is_featured = ?
3 | 0 | 53 | SEARCH m USING COVERING INDEX idx_movies_status_featured (status=? AND is_featured=?)

Q37 · M · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN status = 'showing' THEN 1 ELSE 0 END) AS showing_c, SUM(CASE WHEN status = 'comingSoon' THEN 1 ELSE 0 END) AS coming_c, SUM(CASE WHEN status = 'ended' THEN 1 ELSE 0 END) AS ended_c, SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS feat_c FROM movies
3 | 0 | 211 | SCAN movies USING COVERING INDEX idx_movies_status_featured

Q38 · M · bind=4
EXPLAIN QUERY PLAN SELECT m.id, m.slug, m.name, m.age, m.duration, m.start_date, m.status, m.is_featured, m.image_portrait, m.image_landscape, m.trailer, m.description, (SELECT COUNT(*) FROM showtimes s WHERE s.movie_id = m.id AND s.status = 'OPEN') AS open_showtimes FROM movies m WHERE m.status = ? AND m.is_featured = ? ORDER BY m.is_featured DESC, m.start_date DESC, m.id DESC LIMIT ? OFFSET ?
10 | 0 | 61 | SEARCH m USING INDEX idx_movies_status_featured (status=? AND is_featured=?)
35 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
40 | 35 | 55 | SEARCH s USING COVERING INDEX idx_showtimes_lookup (movie_id=?)
68 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q39 · S · bind=4
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM showtimes s WHERE s.room_id = ? AND s.show_date >= ? AND s.show_date <= ? AND s.status = ?
3 | 0 | 46 | SEARCH s USING COVERING INDEX idx_showtimes_room_status_date (room_id=? AND status=? AND show_date>? AND show_date<?)

Q40 · S · bind=6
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

Q41 · X · bind=0
EXPLAIN QUERY PLAN SELECT s.id, s.room_id, r.name AS room_name, c.name AS cinema_name, s.show_date, s.show_time, m.duration, (SELECT COUNT(*) FROM bookings b WHERE b.showtime_id = s.id AND (b.status = 'PAID' OR (b.status = 'PENDING' AND b.expires_at > datetime('now')))) AS active_bookings FROM showtimes s INNER JOIN movies m ON m.id = s.movie_id INNER JOIN rooms r ON r.id = s.room_id INNER JOIN cinemas c ON c.id = s.cinema_id WHERE s.status = 'OPEN' ORDER BY s.room_id, s.show_date, s.show_time, s.id
10 | 0 | 62 | SEARCH s USING INDEX idx_showtimes_status_date_time (status=?)
15 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
20 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?)
25 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
34 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
41 | 34 | 0 | MULTI-INDEX OR
42 | 41 | 0 | INDEX 1
51 | 42 | 61 | SEARCH b USING INDEX idx_bookings_status_exp (status=?)
56 | 41 | 0 | INDEX 2
71 | 56 | 50 | SEARCH b USING INDEX idx_bookings_status_exp (status=? AND expires_at>?)
94 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY
```

</details>

<details><summary>Q42–Q50 · Phase 4 · Danh sách người dùng</summary>

```text
Q42 · U role · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE u.role = ? AND u.is_active = 1
3 | 0 | 54 | SEARCH u USING COVERING INDEX idx_users_role_active_created (role=? AND is_active=?)

Q43 · U role · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q44 · U role · bind=5
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE u.role = ? AND u.is_active = 1 ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
10 | 0 | 61 | SEARCH u USING INDEX idx_users_role_active_created (role=? AND is_active=?)
29 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
35 | 29 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)
59 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
65 | 59 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
91 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
96 | 91 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)

Q45 · U email · bind=3
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE (lower(u.email) LIKE ? OR lower(u.name) LIKE ? OR u.phone LIKE ?)
3 | 0 | 216 | SCAN u

Q46 · U email · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q47 · U email · bind=7
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE (lower(u.email) LIKE ? OR lower(u.name) LIKE ? OR u.phone LIKE ?) ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
9 | 0 | 216 | SCAN u
37 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
43 | 37 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)
67 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
73 | 67 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
99 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
104 | 99 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)
119 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q48 · U phone · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM users u WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ?
8 | 0 | 43 | SEARCH u USING COVERING INDEX idx_users_phone_unique (phone=?)

Q49 · U phone · bind=0
EXPLAIN QUERY PLAN SELECT COUNT(*) AS all_c, SUM(CASE WHEN role = 'MEMBER' THEN 1 ELSE 0 END) AS m_c, SUM(CASE WHEN role = 'STAFF' THEN 1 ELSE 0 END) AS s_c, SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS a_c, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS d_c FROM users
3 | 0 | 212 | SCAN users USING COVERING INDEX idx_users_role_active_created

Q50 · U phone · bind=5
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.role, u.is_active, u.disabled_at, u.disabled_reason, u.created_at, COALESCE((SELECT SUM(delta) FROM stars_ledger sl WHERE sl.user_id = u.id AND (sl.expires_at IS NULL OR sl.expires_at > datetime('now'))), 0) AS stars_balance, COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.user_id = u.id AND b.status = 'PAID' AND COALESCE(b.paid_at, b.created_at) >= ? AND COALESCE(b.paid_at, b.created_at) < ?), 0) AS annual_spend, (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings_count FROM users u WHERE u.phone IS NOT NULL AND trim(u.phone) != '' AND u.phone = ? ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
15 | 0 | 45 | SEARCH u USING INDEX idx_users_phone_unique (phone=?)
33 | 0 | 0 | CORRELATED SCALAR SUBQUERY 1
39 | 33 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)
63 | 0 | 0 | CORRELATED SCALAR SUBQUERY 2
69 | 63 | 61 | SEARCH b USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)
95 | 0 | 0 | CORRELATED SCALAR SUBQUERY 3
100 | 95 | 53 | SEARCH b USING COVERING INDEX idx_bookings_user (user_id=?)
```

</details>

<details><summary>Q51–Q62 · Phase 4 · Chi tiết người dùng</summary>

```text
Q51 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT u.id, u.email, u.phone, u.name, u.gender, u.birth_date, u.role, u.is_active FROM sessions s INNER JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > datetime('now') LIMIT 1
6 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_sessions_2 (token_hash=?)
18 | 0 | 46 | SEARCH u USING INDEX sqlite_autoindex_users_1 (id=?)

Q52 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
4 | 0 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_created (user_id=?)

Q53 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(total_amount), 0) AS total FROM bookings WHERE user_id = ? AND status = 'PAID' AND COALESCE(paid_at, created_at) >= ? AND COALESCE(paid_at, created_at) < ?
4 | 0 | 61 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)

Q54 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT id, email, phone, name, gender, birth_date, role, is_active, disabled_at, disabled_reason, created_at FROM users WHERE id = ? LIMIT 1
4 | 0 | 39 | SEARCH users USING INDEX sqlite_autoindex_users_1 (id=?)

Q55 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(delta), 0) AS balance FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
4 | 0 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_created (user_id=?)

Q56 · U detail · bind=2
EXPLAIN QUERY PLAN SELECT COALESCE((SELECT SUM(delta) FROM stars_ledger WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))), 0) - COALESCE((SELECT SUM(stars_used) FROM bookings WHERE user_id = ? AND status = 'PENDING' AND expires_at > datetime('now')), 0) AS balance
1 | 0 | 0 | SCAN CONSTANT ROW
4 | 0 | 0 | SCALAR SUBQUERY 1
10 | 4 | 62 | SEARCH stars_ledger USING INDEX idx_stars_ledger_user_created (user_id=?)
36 | 0 | 0 | SCALAR SUBQUERY 2
42 | 36 | 50 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=? AND expires_at>?)

Q57 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT COALESCE(SUM(total_amount), 0) AS total FROM bookings WHERE user_id = ? AND status = 'PAID' AND COALESCE(paid_at, created_at) >= ? AND COALESCE(paid_at, created_at) < ?
4 | 0 | 61 | SEARCH bookings USING INDEX idx_bookings_user_status_exp (user_id=? AND status=?)

Q58 · U detail · bind=3
EXPLAIN QUERY PLAN SELECT b.id, b.booking_code, m.name AS movie_name, m.image_portrait AS movie_poster, c.name AS cinema_name, c.address AS cinema_address, r.name AS room_name, s.show_date, s.show_time, s.format, b.total_amount, (b.voucher_discount + b.stars_discount) AS discount_amount, b.stars_used, b.voucher_code, b.checked_in_at, b.expires_at, CASE WHEN b.status = 'PENDING' AND b.expires_at <= datetime('now') THEN 'EXPIRED' ELSE b.status END AS status, b.seat_snapshot, b.qr_token, b.created_at FROM bookings b INNER JOIN showtimes s ON s.id = b.showtime_id INNER JOIN movies m ON m.id = s.movie_id INNER JOIN cinemas c ON c.id = s.cinema_id LEFT JOIN rooms r ON r.id = s.room_id WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?
18 | 0 | 61 | SEARCH b USING INDEX idx_bookings_user (user_id=?)
25 | 0 | 46 | SEARCH s USING INDEX sqlite_autoindex_showtimes_1 (id=?)
30 | 0 | 46 | SEARCH m USING INDEX sqlite_autoindex_movies_1 (id=?)
35 | 0 | 46 | SEARCH c USING INDEX sqlite_autoindex_cinemas_1 (id=?)
40 | 0 | 46 | SEARCH r USING INDEX sqlite_autoindex_rooms_1 (id=?) LEFT-JOIN
98 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q59 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT sl.id, sl.booking_id, b.booking_code, sl.delta, sl.type, sl.idempotency_key, sl.expires_at, sl.created_at, sl.description FROM stars_ledger sl LEFT JOIN bookings b ON b.id = sl.booking_id WHERE sl.user_id = ? ORDER BY sl.created_at DESC, sl.rowid DESC
6 | 0 | 62 | SEARCH sl USING INDEX idx_stars_ledger_user_created (user_id=?)
13 | 0 | 46 | SEARCH b USING INDEX sqlite_autoindex_bookings_1 (id=?) LEFT-JOIN
45 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q60 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT code, value, min_order, max_usage, used_count, valid_to FROM vouchers WHERE owner_user_id = ? ORDER BY rowid DESC
4 | 0 | 62 | SEARCH vouchers USING INDEX idx_vouchers_owner (owner_user_id=?)

Q61 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT booking_id, seat_code FROM booking_seats WHERE booking_id IN (?)
3 | 0 | 62 | SEARCH booking_seats USING INDEX idx_booking_seats_booking_id (booking_id=?)

Q62 · U detail · bind=1
EXPLAIN QUERY PLAN SELECT bc.booking_id, cb.name, bc.quantity FROM booking_combos bc INNER JOIN combos cb ON cb.id = bc.combo_id WHERE bc.booking_id IN (?)
5 | 0 | 62 | SEARCH bc USING INDEX idx_booking_combos_booking_id (booking_id=?)
12 | 0 | 46 | SEARCH cb USING INDEX sqlite_autoindex_combos_1 (id=?)
```

</details>

<details><summary>Q63–Q67 · Phase 4 · CMS</summary>

```text
Q63 · B · bind=0
EXPLAIN QUERY PLAN SELECT id, title, image_url, link_url, sort_order, is_active FROM banners ORDER BY sort_order ASC, id ASC
3 | 0 | 216 | SCAN banners
14 | 0 | 0 | USE TEMP B-TREE FOR ORDER BY

Q64 · P · bind=1
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM promotions WHERE is_active = ?
3 | 0 | 54 | SEARCH promotions USING COVERING INDEX idx_promotions_active (is_active=?)

Q65 · P · bind=3
EXPLAIN QUERY PLAN SELECT id, slug, name, image_landscape, summary, content, valid_from, valid_to, is_active FROM promotions WHERE is_active = ? ORDER BY is_active DESC, name ASC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH promotions USING INDEX idx_promotions_active (is_active=?)
42 | 0 | 0 | USE TEMP B-TREE FOR LAST TERM OF ORDER BY

Q66 · C · bind=2
EXPLAIN QUERY PLAN SELECT COUNT(*) AS total FROM articles WHERE category = ? AND is_active = ?
4 | 0 | 62 | SEARCH articles USING INDEX idx_articles_cat_created (category=?)

Q67 · C · bind=4
EXPLAIN QUERY PLAN SELECT id, slug, category, title, image, summary, content, is_active, created_at FROM articles WHERE category = ? AND is_active = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
10 | 0 | 62 | SEARCH articles USING INDEX idx_articles_cat_created (category=?)
```

</details>

<a id="s6"></a>
## 6. Phát hiện và tồn đọng theo mức độ

P0 chặn nâng cấp vì mất dữ liệu hoặc không thể commit. P1 cần khắc phục trước khi mở giao dịch và quyền quản trị thật. P2 cần có kế hoạch xử lý và phép đo lại. P3 là bảo trì và chất lượng hiển thị. Tác động dự kiến được tách khỏi hiện tượng đã đo.

| Mã lỗi | Mức độ | File:line | Bằng chứng tái hiện | Tác động thực tế | Đề xuất cách vá gọn |
|---|---|---|---|---|---|
| DB-01 | **P0** | `0016_admin_catalog_lifecycle.sql:3,40–41`, `0001_init_schema.sql:46,146,163` | 6.307 → 0 suất sau DROP ở DB trắng. DB có PAID còn 0 ghế, 1 lỗi FK trước COMMIT, phải rollback. §5.1. | Có thể mất toàn bộ lịch hoặc dừng nâng cấp khi đang có vé đã bán. | Dựng lại quan hệ cha/con theo thứ tự an toàn với FK bật. Sao lưu, diễn tập khôi phục và so ID, số lượng, tổng tiền trước/sau. DB đã qua 0016 cần đối chiếu bản sao trước khi phục hồi, không chạy lại seed đè lịch thật. |
| IAM-01 | **P1** | `R/adminUserActionRepository.ts:15–20,31–40,63–68` | 2 lời gọi hạ quyền đồng thời cùng qua COUNT, cả 2 fulfilled, còn 0 ADMIN. Thử khóa qua Hono vẫn còn 1. | Có thể tự loại toàn bộ quản trị viên trong một lịch ghi hợp lệ. | Đưa điều kiện còn ADMIN khác vào chính UPDATE hoặc trigger bảo vệ. Gắn xóa phiên và audit vào lần chuyển thực sự thắng. Test song song cả khóa và đổi role. |
| IAM-02 | **P1** | `H/adminCheckinRoutes.ts:38–50`, `R/adminCheckinRepository.ts:17–36`, `R/adminOrderDetailRepository.ts:40–46` | STAFF nhận totalAmount, đơn giá combo 10000 và nguyên ghi chú email giả. | Ngoài phạm vi soát vé, có thể thấy số tiền và dữ liệu liên hệ. | DTO theo allowlist riêng từng vai trò, bỏ giá và nội dung ghi chú thô cho STAFF. Kiểm tra khóa lồng nhau với mẫu có giá trị. |
| CMS-01 | **P1** | `H/adminCmsRoutes.ts:24–36,62,84,100`, `H/adminCatalogRoutes.ts:38–44,89–94` | PATCH chỉ isActive=false đều 200. Bài dài 9 → 0, blog → review. Khuyến mãi 9 → 0 và ảnh về mặc định. Banner mất link, 5 → 0. Combo mất mô tả và ảnh. | Quản trị viên chỉ định ẩn nhưng dữ liệu đã lưu bị ghi đè. | Tách schema tạo có default khỏi schema sửa toàn trường optional, chỉ ghi trường có mặt. Test ẩn/mở lại và so từng trường. |
| AUD-01 | **P1** | `R/adminOrderDetailRepository.ts:78–86,100–116`, `R/adminPaymentRepository.ts:54–70` | Hai lần hoàn đồng thời ở repo có 1 thành công, 1 BOOKING_ALREADY_CHECKED_IN dù lần kia đã hoàn, 1 REFUND nhưng 2 ADMIN_BOOKING_REFUNDED. Resolve trên MATCHED trả 404 vẫn có PAYMENT_ALERT_RESOLVED. | Audit ghi thêm một sự kiện thành công giả. Đối soát có thể đếm sai hoặc quy nhầm thao tác. | Dùng mã thao tác duy nhất gắn với dòng thắng, INSERT SELECT log chỉ khi chuyển trạng thái thành công. Phân loại lại 409 theo trạng thái thực. |
| AUD-02 | **P1** | `R/adminCatalogShowtimeRepository.ts:45–59`, `R/adminShowtimeBatchRepository.ts:88–94`, `R/adminShowtimeOverlapRepository.ts:100–113`, `H/adminCheckinRoutes.ts:38–50`, `R/adminPaymentRepository.ts:59–70,77–104`, `H/bookingWriteRoutes.ts:88–97` | Tạo lịch đơn, tạo lô, dọn, check-in tay và resolve có hoàn đều ghi log sau thay đổi. Check-in QR 200 → 0 log. ADMIN hủy đơn PENDING của người dùng qua URL chung 200 → thêm 0 log. | Thao tác thực có thể thiếu truy vết. Client thử lại sau lỗi log có thể lặp nghiệp vụ. | Ghi log cùng batch có điều kiện cho từng lần ghi hoặc từng phần hoàn tất. Ghi QR không lưu mã bí mật. Buộc hủy hộ đi qua dịch vụ Admin có lý do. |
| OPS-01 | **P1** | `R/adminCinemaRepository.ts:14–16,63–71,104–112`, `R/cinemaRepository.ts:22` | Có PAID, đóng suất 200, sửa số hàng phòng 200, tắt rạp 200. API khách còn rạp bị tắt. | Sơ đồ phòng thay đổi sau khi bán, dữ liệu khách và vận hành lệch nhau. | Kiểm tra vé còn hiệu lực độc lập với trạng thái OPEN. Áp dụng điều kiện ngay khi ghi. Lọc rạp active trên luồng bán, giữ dữ liệu lịch sử của vé. |
| OPS-02 | **P1** | `R/adminShowtimeBatchRepository.ts:43–94`, `R/adminShowtimeListRepository.ts:76–95` | Đóng suất, thêm suất trùng, mở lại được 200. Hai lô lệch 5 phút cùng ghi được. Lỗi tại lô thứ hai trả 500, còn 40 dòng và 0 log mới. | Một phòng có thể có hai suất OPEN trùng giờ. Lặp lại sau thất bại gặp lịch đã ghi dở. | Kiểm tra xung đột tại thời điểm INSERT hoặc chuyển OPEN, kể cả biên ngày. Bảo đảm nguyên tử cho yêu cầu hoặc lưu tiến độ, request ID và kết quả từng phần để tiếp tục an toàn. |
| FIN-01 | **P1** | `R/adminUserActionRepository.ts:83–113`, `R/adminUserQueryRepository.ts:67` | +20 có hạn cuối năm, −20 không hết hạn. Cho dòng cộng hết hạn, tổng còn −20, I4=1. | Điểm mới có thể bù vào khoản âm không hiển thị. | Gắn bút toán trừ với kỳ điểm nguồn hoặc đối trừ theo lô hết hạn. Test giao năm UTC+7, điểm đang giữ và tổng trước Math.max. |
| FIN-02 | **P1** | `H/adminCatalogRoutes.ts:78–81`, `R/adminCatalogVoucherRepository.ts:89–98` | used_count=3, max_usage=9, valid_from=2027-01-01. PATCH maxUsage=1, validTo=2026-12-31 trả 200, I5=1. | Quota nhỏ hơn số đã dùng, ngày cuối trước ngày đầu. | Kiểm tra khoảng ngày bằng ngày bắt đầu thực. UPDATE có điều kiện theo số đã dùng và lượt còn giữ, xử lý riêng quy ước 0 không giới hạn. |
| LOG-01 | **P1** | `R/auditLogRepository.ts:40–65`, `R/adminUserActionRepository.ts:98–101`, `R/webhookLogRepository.ts:46–64`, `functions/api/services/sepayPayload.ts:5–7` | Marker sâu còn nguyên, 2 reason chứa email giả, 1 IP IPv6 nguyên vẹn, 1 eventId có dạng email trong log. | Log có thể lưu PII vượt mục đích tra soát. | Chỉ lưu trường được phép, loại phần vượt độ sâu, che nội dung tự do theo chính sách, dùng một bộ xử lý IP cho mọi nhánh, xác thực định dạng ID nhà cung cấp. |
| PAY-01 | **P1** | `H/webhooks.ts:12–14,48–80`, `R/adminStatsRepository.ts:37–41` | Buộc ghi ledger thất bại, HTTP 500, 1 transaction RECEIVED, 0 log ERROR. Với khoản thiếu đã quá hạn, HTTP 200, transaction LATE_PAYMENT_NEEDS_REFUND nhưng log UNDERPAID_NEEDS_REFUND. | Bảng điều hành có thể bỏ sót lỗi hoặc phân loại sai nguyên nhân cần hoàn. | Bao phần quyết toán bằng xử lý lỗi có request ID, ghi outcome theo trạng thái đã lưu. Đối soát RECEIVED treo, thử lại có kiểm soát và chống ghi hai lần. |
| SQL-01 | **P2** | `0017_admin_users_and_cms.sql:23–26`, `R/adminOrderDetailRepository.ts:48–56`, `R/adminShowtimeOverlapRepository.ts:29–41` | Q26–27 SCAN và sort, Q41 truy vấn con từng suất. §5.3 cho thấy index thử loại được hai full scan và sort Q41. | Tăng lượng đọc mỗi lần mở đơn hoặc quét lịch khi dữ liệu lớn. | Đo lại trial_2/3/9/10 và hai index ledger bị mất trên dữ liệu đại diện. Chọn theo rows_read, chi phí ghi và p95. |
| SQL-02 | **P2** | `R/adminStatsRepository.ts:16–50`, `R/adminUserQueryRepository.ts:26–58,90–101`, `R/memberRepository.ts:90–106`, `H/adminCatalogRoutes.ts:60–64` | Q04, Q09, Q45/47 quét bảng. Lịch sử đọc hết rồi slice 50, GET voucher không có tham số trả toàn bộ. | Tăng tải, bộ nhớ và thời gian phản hồi. | Giới hạn ở SQL, tìm email chính xác trước, dùng con trỏ và tổng hợp KPI. Giữ tương thích response khi chuyển UI sang phân trang. |
| OPS-03 | **P2** | `R/adminShowtimeOverlapRepository.ts:49–82,100–114` | Suất sau có vé trở thành lastKept trước khi dựng mẫu, keepId=conflictId. Còn 2 OPEN. Dọn seed cần 114 UPDATE. | Mẫu không thể hiện đúng hai suất, khó duyệt thủ công. Có rủi ro giới hạn Worker theo gói. | Giữ ID trước khi đổi lastKept, tách hàng đợi cặp được bảo vệ. Phân lô có kiểm soát và đo quota trước triển khai. |
| SEC-01 | **P2** | `H/adminCatalogRoutes.ts:55,71,78`, `H/adminCheckinRoutes.ts:12`, `H/adminPaymentRoutes.ts:12`, `H/adminOrderRoutes.ts:63` | 5/28 route ghi thiếu enforceAuthRateLimit. GET export 2.000 đơn có 50 lượt bind trong fixture. | Tăng chi phí gọi lặp và tải sao kê. | Đặt hạn mức theo actor, loại thao tác và IP khi phù hợp, kiểm tra 429 và Retry-After. Đo riêng tải máy soát vé. |
| UX-01 | **P2** | `H/adminCmsRoutes.ts:45–47,73,89`, `U/AdminComboPanel.tsx:38,47`, `U/orders/AdminOrdersView.tsx:47,54`, §4.4 | limit=51 trả 500 ở hai danh sách. Combo 400 có Invalid input. Sáu chỗ truyền lỗi thô. | Sai loại lỗi, có thể hiển thị tiếng Anh hoặc thử lại vô ích. | Dùng safeParse trả 400 INVALID_QUERY, đưa 6 luồng qua mapApiErrorToFeedback, test cả CSV không phải JSON. |
| UI-01 | **P2** | `M/useAdminCatalogQueries.ts:40`, `U/AdminVoucherPanel.tsx:17–31,74–90`, `U/users/AdminUserDetailModal.tsx:106–128`, `src/features/admin/api/adminUsersCmsApi.ts:13` | Thiếu caller tạo rạp, điều khiển thời hạn, quota và phạm vi voucher và danh sách E-Voucher. DTO voucher khác dữ liệu thực. | Một số tác vụ API chưa hoàn thành được trong Dashboard. | Nối form rạp, bộ lọc và chỉnh voucher, chuẩn hóa kiểu E-Voucher và kiểm thử đủ vòng đời bằng UI. |
| UI-02 | **P2** | `M/useAdminCatalogQueries.ts:27–112`, `M/useAdminQueries.ts:46–91`, `M/useAdminUsersCmsQueries.ts:34–100`, `M/useAdminOrdersQueries.ts:31–52` | Đối chiếu 8 nhóm invalidation tại §3.5, ví dụ check-in chưa xóa cache chi tiết đơn. | Người dùng có thể thấy dữ liệu cũ sau thao tác. Thời gian tồn tại thực chưa đo. | Thống nhất key theo thực thể, test cập nhật danh sách/chi tiết đang mở và cache public theo chính sách. |
| FIN-03 | **P2** | `R/adminOrderDetailRepository.ts:103–110`, `R/adminRevenueRepository.ts:29–52` | Sau hoàn, I9=1 dù có 1 REFUND. refundedAmount tính vào ngày thanh toán. | Đọc máy móc I9 có thể báo sai. Số tiền theo ngày chưa đại diện ngày ngân hàng trả. | Tách kiểm tra phát sinh sai thời điểm khỏi đối trừ lịch sử. Xác định chính sách trả điểm/quota, lưu mốc hoàn và chứng từ riêng nếu cần đối soát ngân hàng. |
| QA-01 | **P2** | `T/adminAuditAndWebhooks.test.ts:33–38`, `H/adminRouteShared.ts:82–87` | Test cố định ngày 05/01/2027 đòi 201. Validation từ chối ngày quá khứ. Suite hiện qua. | Theo mã hiện tại, từ 06/01/2027 giờ VN ca này sẽ vi phạm điều kiện ngày. Chưa chạy ở đồng hồ tương lai. | Dùng ngày VN tương đối hoặc cố định đồng hồ trong test. Bổ sung test regression cho P0 và các ca cạnh tranh. |
| UI-03 | **P3** | `src/features/hero-banner/ui/HeroCarousel.tsx:10,24–30,62` | Public API trả 12 banner, carousel cắt 8. Link ngoài mẫu /dat-ve/ về trang đang chiếu. | Thứ tự thấp và đích chiến dịch có thể không phản ánh như người biên tập mong đợi. | Ghi rõ giới hạn hiển thị và loại đích trong CMS, hỗ trợ đích hợp lệ theo chính sách. |
| DEV-01 | **P3** | `e2e/05-admin-rbac-checkin-and-alerts.spec.ts:1–160`, `U/AdminShowtimeForm.tsx:14`, §2.2 | Một tệp TS vượt 120 dòng, form cũ ngoài đồ thị và 34 ứng viên export mới. | Khó bảo trì, có thể sửa nhầm form không còn dùng. | Tách helper có trách nhiệm rõ, xác nhận caller trước khi thu hẹp export hoặc bỏ form cũ. |

<a id="s7"></a>
## 7. Checklist trước khi triển khai Cloudflare Production

**Tất cả bước trên hạ tầng thật dưới đây đều NOT VERIFIED.** Phiên này chỉ có phép đo local. Đây là thứ tự điều kiện phát hành, không phải lịch sử đã thực hiện.

- [ ] **Chủ hệ thống và QA** đóng DB-01 và toàn bộ P1. Thêm kiểm thử nâng cấp có đơn, cạnh tranh đổi quyền, hủy/hoàn, cập nhật một trường, webhook lỗi và lịch nhiều lô. Chạy lại typecheck, Vitest, build kép, Playwright và 10 bất biến trên bản vá.
- [ ] **DBA** xác định D1 đích, phiên bản đã áp dụng, bản sao lưu và điểm phục hồi. Diễn tập restore và nâng cấp với foreign_keys bật. So ID, số dòng lịch, ghế, đơn, giao dịch, QR theo số lượng, tổng tiền và sổ điểm. Yêu cầu integrity_check=ok và foreign_key_check rỗng.
- [ ] **DBA** chỉ sau khi sửa và diễn tập thành công mới áp dụng các migration còn thiếu theo thứ tự 0014 → 0015 → 0016 đã xử lý an toàn → 0017 và bản sửa tiếp theo nếu có. Không phát lại migration đã áp dụng. Nếu remote đã qua 0016, đối chiếu snapshot, khôi phục dữ liệu thiếu sau phê duyệt và kiểm index ledger trước khi mở ghi.
- [ ] **Vận hành rạp** đo lại số suất OPEN và cặp kề nhau theo từng phòng. Mốc 5.496 là số cặp lịch mẫu tại §5.6. Chạy GET overlaps và POST cleanup-overlaps với dryRun=true trên tập đã xác định. Đối chiếu danh sách, bảo vệ PAID/PENDING và xử lý cặp có vé thủ công. Chỉ khi đã phê duyệt phạm vi, có backup và kiểm quota mới dọn theo lô. Đếm lại xung đột, vé, ghế, log và các ID đã đổi trạng thái. Không chạy dọn nếu lịch đã biến mất.
- [ ] **Hạ tầng** kiểm tra binding DB, ASSETS, custom domain, TLS, redirect SPA, WAF, CORS/CSRF và chính sách cache. Cấu hình đúng môi trường cho JWT_SECRET, SEPAY_WEBHOOK_SECRET và thông tin nhận tiền theo `functions/api/lib/db.ts:26–30`. Dùng kho secret, hạn chế quyền đọc, không in giá trị. Xác nhận đường webhook không bị challenge, vẫn phải xác thực riêng. Đo lại CSP, noindex, geolocation và 0 chunk Admin trên hai URL khách.
- [ ] **Quản trị truy cập** thử một ADMIN dự phòng còn hoạt động, thu hồi phiên, kiểm tra vai trò thực và dấu vết thao tác. Đặt thời hạn lưu audit và webhook, kiểm soát người được xuất CSV và dữ liệu có thể nhận diện.
- [ ] **Sản phẩm** chọn nhà cung cấp thư và quy trình khôi phục mật khẩu hoặc thông báo rõ chức năng chưa mở. `H/auth.ts:101–107` hiện nhận email hợp lệ rồi trả 503 SERVER_MISCONFIGURED khi đo ở Hono. Nếu mở gửi thư, kiểm chứng gửi, hết hạn, sử dụng một lần và thu hồi phiên.
- [ ] **Tài chính và QA** sau khi được phép thực hiện 1 đơn giá trị thấp bằng VietQR thật. Đối chiếu app ngân hàng, mã đơn, event, trạng thái MATCHED/PAID, ghế, QR, điểm, voucher, webhook, doanh thu và audit. Xác nhận gửi lại cùng sự kiện không cộng tiền/điểm thêm. Ghi nhận chứng từ và quy trình hoàn riêng.
- [ ] **Vận hành Worker** kiểm Cron `*/15 * * * *` ở `wrangler.jsonc:6`, `functions/worker.ts:10–12`, `R/seatHoldCleanupRepository.ts:4–20,30–41`. Quan sát ít nhất hai chu kỳ, kiểm tra giữ ghế, đơn PENDING hết hạn, phiên và hạn mức hết hạn. Theo dõi tồn đọng nếu quá sức xử lý mỗi lượt.
- [ ] **Trực vận hành** chuẩn bị ngưỡng cảnh báo 5xx, 429, RECEIVED treo, sai lệch đối soát, thiếu log, hàng đợi cron, p95 và rows_read. Khi mất lịch, vi phạm bất biến hoặc sai tiền, dừng mở bán, khóa ghi liên quan, bảo toàn chứng cứ, quay về Worker tương thích và phục hồi D1 từ điểm đã diễn tập. Đối soát các giao dịch phát sinh trong khoảng phục hồi trước khi mở lại.

<a id="s8"></a>
## 8. Xác nhận chỉ đọc và dọn sạch

**Phạm vi ghi.** Báo cáo đích đã có từ đầu dưới dạng untracked, 24.983 byte, SHA-256 trước khi cập nhật `dbc22803b97d72b69f36e32e915a2f594af5606cfffb493829a49ca890a6726e`. Chỉ thay nội dung đúng tệp này. Không sửa file sản phẩm, test, migration, cấu hình hay tài liệu khác. Các lệnh bắt buộc sinh đầu ra build/test và dữ liệu D1 local phục vụ E2E. Không commit, push, deploy, truy cập D1 remote hay in giá trị secret.

**Kết quả cuối của `node e2e/helpers/cleanupD1.mjs`**, sau khi kết thúc kiểm tra trình duyệt bổ sung. Toàn bộ 19 bộ đếm bằng 0.

```text
D1 local .wrangler/e2e {"test_payment_transactions":0,"test_webhook_logs":0,"test_audit_logs":0,"test_booking_combos":0,"test_booking_seats":0,"test_bookings":0,"test_seat_holds":0,"test_stars_ledger":0,"test_sessions":0,"test_vouchers":0,"test_combos":0,"test_promotions":0,"test_articles":0,"test_banners":0,"rate_limits":0,"test_users":0,"test_showtimes":0,"test_rooms":0,"test_movies":0}
EXIT 0 ms=1644
```

Đếm độc lập D1 E2E sau dọn. Số liệu trùng ngay trước phiên chạy.

```json
[{"migrations":17,"users":0,"bookings":0,"shows":0,"rates":0,"audit":0,"webhooks":0}]
```

D1 local mặc định chỉ đọc có 17 migration, 0 users, bookings, shows, holds, tx, ledger, rates, audit và hooks. Mười chỉ báo đều 0 và foreign_key_check trả []. Các bộ đếm dọn mẫu không khẳng định toàn bộ danh mục seed trống. Các phép diễn tập migration, dữ liệu âm, lô, đối chứng index và Hono chỉ tạo DatabaseSync(':memory:') và đóng trong finally, kể cả DB nguồn sao chép lịch. Không để lại file SQLite tạm. Worker thử và Chromium đã dừng.

**Git tại thư mục gốc** · exit 0. Trạng thái khi bắt đầu và khi kết thúc giống nhau. Tệp báo cáo là đường dẫn duy nhất ngoài Git. Không dùng riêng git status để chứng minh nội dung tệp đã theo dõi không đổi.

```text
> git status --short
?? docs/qa-audit/ADMIN_PHASES_1_TO_4_MASTER_AUDIT.md
> git log -n 6 --oneline
fe3b5a6 feat(admin): complete phase 4 user management, rbac & cms
4982c76 feat(admin): complete phase 3 catalog crud, batch showtimes & overlap cleanup
e4b6992 feat(admin): complete phase 2 orders management, revenue summary & csv export
b5da0b5 feat(admin): complete phase 1 admin shell, migration 0015 audit & webhook logs
6918edd feat(hardening): complete pre-admin production hardening sprint
b6441d8 docs(audit): add pre-admin production and forensic audit reports
```

| Đối chiếu | Trước | Sau |
|---|---|---|
| HEAD | `fe3b5a6f85d802bd92c6815b0dc25cf3bb35897c` | `fe3b5a6f85d802bd92c6815b0dc25cf3bb35897c` |
| Tệp được theo dõi | 425 | 425 |
| SHA-256 | `59148c3cc8b4a67718d10c42e8fc58537617ee4880c2e1aeb1c092c12bc53e5e` | `59148c3cc8b4a67718d10c42e8fc58537617ee4880c2e1aeb1c092c12bc53e5e` |

Tính SHA-256 trên danh sách `git ls-files -z` đã sắp thứ tự, mỗi mục gồm tên đường dẫn, một byte NUL và toàn bộ byte của file trên ổ đĩa. Phạm vi hash là tệp Git theo dõi. Báo cáo untracked và đầu ra sinh tự động bị Git bỏ qua nằm ngoài phép tính.
