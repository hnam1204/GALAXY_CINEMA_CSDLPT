# Báo Cáo Rà Soát Modal, Hộp Thoại Xác Nhận, Banner, Toast & Cơ Chế Thông Báo — CINEMAVERSE

- **Ngày kiểm toán**: 2026-12-31
- **Phạm vi**: Toàn bộ `src/` (React 19 + Tailwind CSS v4 + TanStack Query + Zustand) & đối chiếu mã lỗi từ `functions/api/`
- **Chế độ**: Strictly Read-Only với mã sản phẩm (`0` file trong `src/`, `functions/`, `migrations/`, `public/`, `index.html`, `e2e/` bị chỉnh sửa)
- **Môi trường kiểm chứng live**: Localhost `http://localhost:5173` + `http://127.0.0.1:8788` (Playwright Chromium `1440×900` & `390×844`, `hasTouch: true`)

---

## 1. Kiểm Kê Tĩnh 100% Modal, Overlay & Cơ Chế Thông Báo Trong `src/`

### 1.1. Tổng quan nhanh
- **Native Browser Dialogs (`window.alert` / `window.confirm` / `window.prompt`)**: **`0`** lời gọi trong toàn bộ `src/`.
- **Modal / Dialog dùng `src/shared/ui/Modal.tsx`**: **`2`** nơi duy nhất (`AuthModal`, `TrailerModal`).
- **Custom Overlay (`fixed inset-0`)**: **`1`** nơi (`MobileDrawer.tsx:55`).
- **Hệ thống Toast dùng chung**: **Chưa có (`0`)**.
- **Error Code Mapper tập trung (`error.code -> thông điệp tiếng Việt`)**: **Chưa có (`0`)** — hiện hiển thị trực tiếp `error.message` từ `ApiError` hoặc chuỗi fallback rải rác từng component.

### 1.2. Bảng kiểm kê đầy đủ (100% `src/`)

| File:Line | Component | Loại | Trạng thái | Điều kiện kích hoạt | Cách đóng & Hành động tiếp theo |
|---|---|---|---|---|---|
| `src/shared/ui/Modal.tsx:84-122` | `Modal` | Modal nền (`role="dialog"`) | Shell | `open === true` | Click backdrop, phím `Esc`, nút `X` (`aria-label="Đóng"`). Không có `dismissible={false}` / `isBusy`. |
| `src/features/auth/ui/AuthModal.tsx:31-91` | `AuthModal` | Modal (dùng `Modal`) | Confirm / Error / Success | `useAuthStore.isAuthModalOpen` (bấm Đăng nhập/Đăng ký hoặc Guest bấm Tiếp tục ở Step 2) | Đóng qua `closeAuthModal(false)`. **Bug**: đóng không reset `error` và `forgotSent`. |
| `src/features/auth/ui/AuthModal.tsx:36-40` | `AuthModal` (`authModalNotice`) | Banner inline | Info | Mở modal có `options.notice` (ví dụ Guest Step 2) | Tự xóa khi `closeAuthModal()`. |
| `src/features/auth/ui/AuthModal.tsx:42-46` | `AuthModal` (`error`) | Inline Alert Box | Error | `LoginForm`, `RegisterForm`, `ForgotPasswordForm` gọi `onError(...)` | Chỉ xóa khi đổi tab hoặc submit lại; **không xóa khi đóng modal**. |
| `src/features/auth/ui/AuthModal.tsx:47-55` | `AuthModal` (`forgotSent`) | Inline Alert Box | Success | `ForgotPasswordForm` gửi `POST /api/auth/forgot-password` thành công | Nút `Quay lại Đăng Nhập` (`changeTab('login')`); **không reset nếu đóng modal rồi mở lại tab Quên mật khẩu**. |
| `src/features/movie-catalog/ui/TrailerModal.tsx:14-31` | `TrailerModal` | Modal (dùng `Modal`) | Media / Fallback | Click nút xem Trailer trên `MovieCard` hoặc `MovieDetailPage` | Nút `X`, backdrop, `Esc`. Nếu thiếu `youtubeId` hiện text *"Trailer đang được cập nhật..."*. |
| `src/app/layouts/MobileDrawer.tsx:55-128` | `MobileDrawer` | Overlay Drawer (`fixed inset-0 z-50`) | Navigation | Bấm nút Hamburger trên Mobile (`< lg`) | Backdrop click, nút `X`, `Esc`, hoặc click link/nút bên trong. |
| `src/features/auth/ui/MemberProfileTab.tsx:84-88` | `MemberProfileTab` | Inline Text | Success / Error | `PATCH /api/member/profile` thành công hoặc lỗi | Ở lại vĩnh viễn tới lần submit tiếp theo (không auto-dismiss). |
| `src/features/auth/ui/MemberTicketsTab.tsx:14-17` | `MemberTicketsTab` | Query State Box | Loading / Error / Empty | `useMemberTickets()` đang tải / lỗi / rỗng | Nút `Thử lại` (`refetch()`) hoặc CTA `Đặt vé ngay`. |
| `src/features/auth/ui/MemberRewardsTab.tsx:59-63` | `MemberRewardsTab` | Query State Box | Loading / Error / Empty | `useStarsHistory()` đang tải / lỗi / rỗng | Nút `Thử lại` (`refetch()`). |
| `src/pages/MemberPage.tsx:31-45` | `MemberPage` | Empty Gate | Warning / Auth | Truy cập `/tai-khoan` khi chưa đăng nhập | 2 nút `Đăng Nhập` / `Đăng Ký Mới` mở `AuthModal`. |
| `src/pages/BookingPage.tsx:17-21` | `BookingPage` | Banner đếm ngược | Warning / Timer | `step >= 3 && step <= 4` | Khi về `00:00`, `useBookingFlowSync.expire()` tự nhả ghế, xóa `pendingBooking`, về Step 2 và hiện text đỏ. |
| `src/pages/BookingPage.tsx:22` | `BookingPage` | Inline Text (`text-red-600`) | Error / Info | `flowError` hoặc `holdMessage` có giá trị (kể cả thông báo thành công *"Đơn cũ đã được hủy..."* ở `useBookingFlowActions.ts:94` cũng bị tô màu **đỏ**!) | Xóa ở lần bấm `handleNext` / `handleBack` tiếp theo. |
| `src/pages/BookingPage.tsx:23-30` | `BookingPage` | Banner inline (`bg-amber-50`) | Warning / Action | `409 ACTIVE_PENDING_BOOKING` khi gọi `holdSelectedSeats` | Chỉ có **1 nút** `Hủy đơn cũ để đặt mới` (thiếu nút *Tiếp tục thanh toán đơn cũ*). |
| `src/features/booking-flow/ui/Step2SeatMap.tsx:21-26` | `Step2SeatMap` | Query State Box | Loading / Error | `useShowtimeSeats()` tải hoặc lỗi | Nút `Thử lại` (`refetch()`). |
| `src/features/booking-flow/ui/Step2SeatMap.tsx:62-66` | `Step2SeatMap` | Inline Alert Box | Error | Chọn quá 8 ghế hoặc vi phạm ghế lẻ (`hasOrphanSeat`) | Tự xóa khi chọn/bỏ chọn ghế hợp lệ tiếp theo. |
| `src/features/booking-flow/ui/Step4VoucherPanel.tsx:18` | `Step4VoucherPanel` | Inline Text | Success / Error | `POST /api/bookings/quote` áp dụng voucher | Đổi nội dung ở lần áp dụng sau (không tự ẩn). |
| `src/features/booking-flow/ui/Step4Checkout.tsx:52-56` | `Step4Checkout` | Static Policy Banner + Inline Error | Warning / Error | Luôn hiển thị cảnh báo không hoàn/đổi vé; `statusMessage` khi poll ra `EXPIRED`/`CANCELLED`/`REFUNDED` hoặc hủy lỗi | Lưu ý: khi chuyển `setStep(2)`, `Step4Checkout` unmount ngay lập tức nên `statusMessage` *"Đơn đã chuyển sang trạng thái..."* bị **mất ngay lập tức**, người dùng không kịp đọc! |
| `src/features/booking-flow/ui/PaymentMethodPanel.tsx:103-114` | `PaymentMethodPanel` | Button state + Inline Spinner | Success / Loading | Bấm `Copy` nội dung CK (`Đã copy` 2s); đang chờ webhook (`Loader2`) | `copied` tự tắt sau 2000ms. Nút `Hủy đơn & Chọn lại` gọi thẳng `onCancel` **không có modal xác nhận**. |
| `src/features/booking-flow/ui/Step5Confirm.tsx:38-68` | `Step5Confirm` | Full-panel Card | Success | Đơn đạt trạng thái `PAID` | 2 nút `Xem lịch sử vé` và `Về Trang Chủ`. |
| `src/pages/AdminPage.tsx:22-35` | `AdminPage` | Access Denied Gate | Error / Forbidden | Chưa đăng nhập hoặc `role` không phải `ADMIN`/`STAFF` | Nút `Về Trang Chủ`. |
| `src/features/admin/ui/AdminDashboardTab.tsx:17-20` | `AdminDashboardTab` | Query State Box | Loading / Error | `useAdminStats()` tải hoặc lỗi | Nút `Thử lại`. |
| `src/features/admin/ui/AdminPaymentAlertsPanel.tsx:22-26,72` | `AdminPaymentAlertsPanel` | Banner / Alert List | Success / Error / Info | Không có alert (banner xanh); có alert (khung đỏ); `STAFF` thấy dòng nhắc chỉ xem | **Thiếu modal xác nhận** khi bấm `Hoàn tiền` (`markRefunded: true`) và **thiếu feedback** khi `resolveMutation` thành công hoặc thất bại! |
| `src/features/admin/ui/AdminCheckinTab.tsx:84-116` | `AdminCheckinTab` | Result Banner Card | Success / Warning / Error | `POST /api/admin/checkin` (Xanh: hợp lệ; Vàng: `ALREADY_CHECKED_IN`; Đỏ: lỗi khác) | Xóa ở lần submit tiếp theo. |
| `src/features/admin/ui/AdminShowtimeForm.tsx:52` | `AdminShowtimeForm` | Inline Text | Info/Error (dùng chung màu xanh `#034ea2`!) | `POST /api/admin/showtimes` thành công hoặc lỗi | Cả lỗi lẫn thành công đều tô cùng màu xanh `#034ea2`. |
| `src/features/admin/ui/AdminVoucherPanel.tsx:46` | `AdminVoucherPanel` | Inline Text | Info/Error (dùng chung màu xanh `#034ea2`!) | `POST /api/admin/vouchers` thành công hoặc lỗi; toggle voucher **không có feedback lỗi/thành công** | Cả lỗi lẫn thành công đều tô cùng màu xanh `#034ea2`. |
| `src/shared/ui/RouteErrorFallback.tsx:6-45` | `RouteErrorFallback` | Full-page Error Fallback | Error | Route crash trong React Router (`errorElement`) | 2 nút `Tải lại trang` và `Về trang chủ`. |
| `src/shared/ui/ErrorBoundary.tsx:12-36` | `ErrorBoundary` | Full-page Error Fallback | Error | Uncaught render error ở root `App.tsx` | Nút `Tải lại trang`. |
| `src/shared/ui/RouteProgressBar.tsx:5-63` | `RouteProgressBar` | Top Progress Bar (`z-[70]`) | Loading | Chuyển route hoặc `useIsFetching() > 0` | Tự ẩn sau 220ms khi tải xong. |
| `src/shared/ui/QueryState.tsx:13-37` | `QueryErrorState` / `QueryEmptyState` | Inline Card | Error / Empty | Dùng tại 9 page/feature (`MovieCatalogSection`, `CinemasPage`, `MovieDetailPage`, `PromotionsPage`, `ReviewsPage`, `PromoDetailPage`, `ArticleDetailPage`, `Step2SeatMap`, `Admin*`, `Member*`) | Nút `Thử lại`. |

---

## 2. Đối Chiếu Gap Analysis: Bộ 8 Modal Tầm Trung + Toast + Inline

| # | Hạng mục chuẩn | Trạng thái | Phân tích chi tiết & Bằng chứng `file:line` |
|---|---|---|---|
| **1** | **Modal #1 — Xác nhận Hủy đơn VietQR (`Confirm`)** | **CHƯA CÓ** | `PaymentMethodPanel.tsx:116` bấm *"Hủy đơn & Chọn lại"* gọi thẳng `Step4Checkout.tsx:40` → `cancelMutation.mutateAsync(pendingBooking.bookingCode)`. Không có hộp thoại xác nhận, không có cảnh báo *"Không hủy nếu bạn đã chuyển khoản"* — rủi ro cao khách vừa chuyển tiền xong lỡ tay bấm hủy gây lệch đối soát SePay (`LATE_PAYMENT_NEEDS_REFUND`). |
| **2** | **Modal #2 — Hết hạn Phiên giữ ghế / QR hết hạn / Suất đóng bán (`Hard Stop`)** | **CÓ NHƯNG CHƯA ĐỦ** | Khi timer về `00:00`, `useBookingFlowSync.ts:35-42` tự nhả ghế, xóa `pendingBooking` (ẩn được VietQR), quay về Step 2 và gắn `holdMessage` dạng 1 dòng text đỏ nhỏ ở đầu trang (`BookingPage.tsx:22`). Tương tự khi polling ra `EXPIRED`/`CANCELLED`, `Step4Checkout.tsx:26-29` gọi `setPendingBooking(null)` + `setStep(2)` làm `Step4Checkout` **unmount ngay**, khiến `statusMessage` biến mất trước khi người dùng kịp nhìn thấy. Với `400 SHOWTIME_CLOSED`, chỉ hiện text đỏ nhỏ ở `BookingPage.tsx:22`, không có Hard-Stop modal rõ ràng dẫn chọn suất khác. |
| **3** | **Modal #3 — Xung đột Đơn chờ thanh toán (`409 ACTIVE_PENDING_BOOKING`)** | **CÓ NHƯNG CHƯA ĐỦ** | Hiện dùng **Banner inline** màu vàng (`BookingPage.tsx:23-30`) thay vì Modal. Chỉ có **1 nhánh** *"Hủy đơn cũ để đặt mới"*; **thiếu hoàn toàn** nhánh *"Tiếp tục thanh toán đơn cũ"* (điều hướng tới `/booking?code=<bookingCode>`). Ngoài ra `expiresAt` đang in thô chuỗi UTC `YYYY-MM-DD HH:MM:SS` từ D1 thay vì giờ VN. |
| **4** | **Modal #4 — Tranh chấp ghế (`409 SEAT_UNAVAILABLE`) & Mất mạng / `5xx` khi giao dịch** | **CHƯA CÓ** | Khi `409 SEAT_UNAVAILABLE` lúc giữ ghế (`useBookingFlowActions.ts:44-49`): chỉ hiện 1 dòng `flowError` ở `BookingPage.tsx:22`, **không tự refetch sơ đồ ghế** (`showtime-seats`) và không tự bỏ chọn các ghế đã bị người khác lấy. Khi đang poll VietQR (`useBookingQueries.ts:50-56`), `Step4Checkout.tsx` **không đọc `statusQuery.isError` hay `statusQuery.failureCount`**: nếu mạng rớt 1 nhịp hay 10 nhịp liên tiếp, UI vẫn quay spinner *"Đang chờ xác nhận chuyển khoản..."* mà không hề cảnh báo mất kết nối hay giữ nút *Thử kiểm tra lại*. |
| **5** | **Modal #5 — Cảnh báo Phiên & Bảo mật (`401`, `403 CSRF_FORBIDDEN`, `429 RATE_LIMITED`)** | **CHƯA CÓ** | `src/shared/api/httpClient.ts:57-66` **không đọc header `Retry-After`** khi gặp `429`. `src/app/App.tsx:6-13` không có global error interceptor cho `QueryCache`/`MutationCache`. Nếu session hết hạn (`401`) khi đang ở Step 3–4 hoặc `/tai-khoan`: Step 3–4 báo lỗi text đỏ chung chung thay vì mở prompt đăng nhập lại; `/tai-khoan` tự silent-null hóa ở `authApi.ts:15` rồi văng về màn hình Guest. Không có cơ chế deduplicate nếu 3 API song song cùng trả `401`. Với `403 CSRF_FORBIDDEN`, chỉ hiện message thô mà không hướng dẫn tải lại trang. |
| **6** | **Modal #6 — Mốc Tài khoản Thành công (`Success`)** | **CÓ NHƯNG CHƯA ĐỦ** | Quên mật khẩu có hộp xanh inline (`AuthModal.tsx:48-55`). Tuy nhiên khi **Đăng ký thành công** từ Header (`useAuthQueries.ts:66`), modal chỉ đóng cái rụp — **không có modal/toast chào mừng `+20 Stars`**. Khi Guest đăng ký từ Step 2 (`useBookingFlowController.ts:64-70`), tự động chạy `holdSelectedSeats()` sang Step 3 nhưng cũng không báo trạng thái *"Đăng ký thành công (+20 Stars), đang giữ ghế..."*. |
| **7** | **Modal #7 — Admin Xác nhận Hoàn tiền & Thu hồi Stars (`markRefunded: true`)** | **CHƯA CÓ** | `AdminPaymentAlertsPanel.tsx:64-70`: bấm nút đỏ `Hoàn tiền` gọi thẳng `resolveMutation.mutate({ ..., markRefunded: true })` **không có modal xác nhận**, không cảnh báo rõ việc hủy ghế & thu hồi Stars đã cộng, và chỉ kiểm tra `!notes[alert.id]?.trim()` (chấp nhận lý do 1 ký tự thay vì `>= 3` ký tự). Thậm chí khi mutation lỗi hoặc thành công cũng **không hiển thị bất kỳ thông báo nào**. |
| **8** | **Modal #8 — Admin Thao tác Nhạy cảm (Toggle Voucher, Manual Check-in)** | **CHƯA CÓ** | `AdminVoucherPanel.tsx:57`: bấm `Đang bật`/`Đã tắt` gọi thẳng `toggleVoucher.mutate(...)` không xác nhận và không hiện toast/lỗi nếu API fail. `AdminCheckinTab.tsx:31`: soát mã thủ công (`bookingCode` + `reason`) gửi thẳng không xác nhận lại mã vé trước khi ghi nhận check-in. (Hiện chưa có UI đóng/xóa suất chiếu trong `AdminCatalogTab`). |
| **9** | **Hệ thống Toast chung & Error Code Mapper tập trung** | **CHƯA CÓ** | **0** Toast provider trong `src/`. Copy STK/nội dung CK chỉ đổi chữ trên nút (`PaymentMethodPanel.tsx:108`); lưu hồ sơ (`MemberProfileTab.tsx:85`), áp voucher (`Step4VoucherPanel.tsx:18`), tạo suất chiếu/voucher (`AdminShowtimeForm.tsx:52`, `AdminVoucherPanel.tsx:46`) đều dùng text inline bám cứng không tự tắt. **Error Code Mapper chưa có**: các chuỗi thô/tiếng Anh vẫn có thể lọt ra UI khi lỗi mạng/HTTP/JSON (xem bảng dưới). |

### 2.1. Danh sách thông điệp lỗi thô / tiếng Anh / hiển thị sai ngữ nghĩa phát hiện được
1. `src/shared/api/httpClient.ts:60`: `response.statusText || 'Request thất bại'` → khi proxy/gateway trả HTML hoặc lỗi không đúng envelope JSON, UI hiển thị nguyên văn tiếng Anh (`Internal Server Error`, `Bad Gateway`, `Too Many Requests`, `Service Unavailable`) hoặc `Failed to fetch` (TypeError của trình duyệt khi rớt mạng).
2. `src/pages/BookingPage.tsx:22` + `src/features/booking-flow/model/useBookingFlowActions.ts:94`: thông báo thành công *"Đơn cũ đã được hủy, bạn có thể giữ ghế mới."* được gán vào `holdMessage` và render bằng class `text-red-600` (màu **đỏ lỗi**).
3. `src/features/booking-flow/ui/Step4Checkout.tsx:27` & `src/features/booking-flow/model/useBookingFlowSync.ts:110`: hiển thị mã enum tiếng Anh thô cho người dùng cuối: `` `Đơn đã chuyển sang trạng thái ${statusQuery.data?.status}` `` / `` `Đơn ${restored.status} không còn hiệu lực` `` (ví dụ *"Đơn EXPIRED không còn hiệu lực"*).
4. `src/features/admin/ui/AdminShowtimeForm.tsx:52` & `AdminVoucherPanel.tsx:46`: cả thông báo thành công lẫn lỗi đều render bằng cùng 1 class màu xanh `text-[#034ea2]`.
5. `functions/api/routes/webhooks.ts:34,40,42`: trả message tiếng Anh (`Invalid SePay webhook API key`, `Invalid JSON payload`, `Invalid SePay payload`) — tuy chỉ là webhook server-to-server nhưng nên chuẩn hóa nhất quán.
6. `src/features/auth/ui/RegisterForm.tsx:93`, `src/pages/BookingPage.tsx:8`, `src/pages/AdminPage.tsx:15,46`, `src/shared/ui/ErrorBoundary.tsx:19`: vẫn còn sót chuỗi thương hiệu cũ `"Galaxy Cinema"` thay vì `"CINEMAVERSE"`.

---

## 3. Kiểm Định Kỹ Thuật Live (Playwright Chromium `1440×900` & `390×844`)

### 3.1. Bảng phân tầng Z-Index thực tế toàn ứng dụng

| Layer / Component | File:Line | Tailwind Class | Computed `z-index` | Ghi chú xung đột |
|---|---|---|---|---|
| `RouteProgressBar` | `src/shared/ui/RouteProgressBar.tsx:53` | `z-[70]` | `70` | Cao nhất (top loading bar) — hợp lý. |
| `HeaderSearch` dropdown | `src/app/layouts/HeaderSearch.tsx:74` | `z-[60]` | **`60`** | **XUNG ĐỘT (P2)**: Cao hơn `Modal` (`z-50`)! |
| `Modal` overlay | `src/shared/ui/Modal.tsx:84` | `z-50` | **`50`** | Bằng `MobileDrawer` & các dropdown Header (`z-50`). |
| `MobileDrawer` overlay | `src/app/layouts/MobileDrawer.tsx:55` | `z-50` | **`50`** | Cùng tầng `50` với `Modal`, chỉ thua nhờ thứ tự DOM. |
| `HeaderMegaMenu` / `HeaderCinemaMegaMenu` / `HeaderSimpleDropdown` / `UserMenuDropdown` | `Header*.tsx`, `UserMenuDropdown.tsx:76` | `z-50` | `50` (trong stacking context `Header` `z-40`) | Bị giới hạn trong `header` (`z-40`), nhưng `HeaderSearch` có `z-[60]` nằm trong `header` `z-40` nên thực tế trên Desktop bị khóa ở stacking context `40` nếu `Modal` nằm ngoài `header` — **tuy nhiên** bản thân con số `z-[60]` gây hiểu lầm kiến trúc và nếu `Header` đổi `z-index` sẽ đè lên `Modal`. |
| `Header` | `src/app/layouts/Header.tsx:50` | `z-40` | `40` | Tạo stacking context riêng cho toàn bộ dropdown bên trong. |
| `QuickBookingBar` | `src/features/quick-booking/ui/QuickBookingBar.tsx:10` | `z-30` | `30` | Nằm dưới Header. |
| `HeroCarousel` controls | `src/features/hero-banner/ui/HeroCarousel.tsx:82,90,97` | `z-20` | `20` | Nằm dưới QuickBookingBar. |

### 3.2. Kết quả đo thực tế từ Playwright Chromium

```json
{
  "desktop": {
    "searchZ": "60",
    "searchOpen": false,
    "modalZ": "50",
    "ariaAttrs": {
      "role": "dialog",
      "ariaModal": "true",
      "ariaLabel": "Hộp thoại",
      "ariaLabelledby": null,
      "ariaDescribedby": null
    },
    "closeBtn": { "w": 31, "h": 31 },
    "errBeforeClose": "Mật khẩu phải có ít nhất 6 ký tự.",
    "errAfterReopen": "Mật khẩu phải có ít nhất 6 ký tự."
  },
  "mobile": {
    "drawerState": { "drawerZ": "50", "bodyOverflowWhenDrawerOpen": "hidden" },
    "immediateOverlap": {
      "dialogInDom": true,
      "asideStillMountedDuringTransition": true,
      "dialogZ": "50",
      "centerHitInsideDialog": true,
      "bodyOverflowImmediate": "hidden"
    },
    "afterDrawerUnmount": {
      "asideMountedAfter400ms": false,
      "bodyOverflowWhileModalOpen": "hidden"
    },
    "registerMetrics": {
      "viewport": { "w": 390, "h": 844 },
      "panelRect": { "x": 16, "y": 47, "w": 358, "h": 749 },
      "scrollerScrollHeight": 749,
      "scrollerClientHeight": 749,
      "hasVerticalScroll": false,
      "docHorizontalOverflow": false,
      "closeBtnRect": { "w": 32, "h": 32 }
    },
    "bodyOverflowAfterModalClose": "",
    "trailerMetrics": {
      "panelRect": { "x": 17, "y": 294, "w": 355, "h": 256 },
      "closeBtnRect": { "w": 28, "h": 28 },
      "hasIframe": true
    }
  }
}
```

### 3.3. Danh sách phát hiện kỹ thuật theo mức độ ưu tiên (`P1` / `P2` / `P3`)

#### P1 — Nghiêm trọng (Ảnh hưởng trực tiếp tới tiền, giao dịch & dữ liệu thật)
1. **[P1-01] Hủy đơn VietQR không có Modal xác nhận (`PaymentMethodPanel.tsx:116`, `Step4Checkout.tsx:40`)**: Bấm 1 chạm hủy ngay đơn đang chờ chuyển khoản mà không cảnh báo khách dừng chuyển tiền → rủi ro tạo giao dịch `LATE_PAYMENT_NEEDS_REFUND`.
2. **[P1-02] Admin Hoàn tiền (`markRefunded: true`) không có Modal xác nhận (`AdminPaymentAlertsPanel.tsx:64-70`)**: Thao tác bất khả nghịch (đổi trạng thái đơn, giải phóng ghế, thu hồi Stars) chạy ngay chỉ với 1 click và ghi chú >= 1 ký tự; không hiện kết quả thành công/lỗi sau khi gọi API.
3. **[P1-03] Polling VietQR bỏ qua hoàn toàn lỗi mạng/`5xx` (`Step4Checkout.tsx:21-29`, `useBookingQueries.ts:50-56`)**: `statusQuery.isError` không được hiển thị; khi đơn chuyển `EXPIRED`/`CANCELLED`, `setStep(2)` unmount `Step4Checkout` khiến `statusMessage` biến mất ngay lập tức.
4. **[P1-04] Thiếu nhánh *"Tiếp tục thanh toán đơn cũ"* ở `409 ACTIVE_PENDING_BOOKING` (`BookingPage.tsx:23-30`)**: Người dùng bị ép hủy đơn cũ hoặc tự gõ URL `/booking?code=...` thay vì có nút quay lại màn hình VietQR cũ.

#### P2 — Trung bình (UX/State Machine/A11y/Bảo mật phiên)
5. **[P2-01] `AuthModal` giữ nguyên lỗi cũ sau khi đóng và mở lại (Đã chứng minh qua Playwright)**: `errBeforeClose === errAfterReopen === "Mật khẩu phải có ít nhất 6 ký tự."` do `AuthModal.tsx:31` không gọi `reset()` khi đóng modal.
6. **[P2-02] Thiếu xử lý `401` hết phiên, `403 CSRF_FORBIDDEN` & `429 Retry-After` (`httpClient.ts:57-66`, `App.tsx:6-13`)**: `httpClient` bỏ qua header `Retry-After`; không có cơ chế deduplicate khi nhiều API đồng thời trả `401`.
7. **[P2-03] `409 SEAT_UNAVAILABLE` không tự đồng bộ lại sơ đồ ghế (`useBookingFlowActions.ts:44-49`)**: Ghế bị tranh chấp vẫn hiện màu cam đang chọn cho tới khi người dùng tự tải lại.
8. **[P2-04] Nút Đóng (`X`) trên Mobile nhỏ hơn chuẩn chạm `40×40px` (Đã đo qua Playwright)**: `TrailerModal` chỉ **`28×28px`** (`Modal.tsx:103`), `AuthModal` chỉ **`32×32px`** (`Modal.tsx:113`).
9. **[P2-05] `Modal.tsx` thiếu `role="alertdialog"`, `aria-labelledby`, `aria-describedby`, `dismissible={false}` / `isBusy` (`Modal.tsx:84-122`)**: Playwright xác nhận `ariaLabelledby: null`, `ariaDescribedby: null`, `AuthModal` rơi về `aria-label="Hộp thoại"` chung chung; có thể bấm `Esc`/backdrop đóng modal khi đang submit.
10. **[P2-06] Phân tầng Z-Index thiếu quy ước (`HeaderSearch.tsx:74` `z-[60]`, `Modal.tsx:84` `z-50`, `MobileDrawer.tsx:55` `z-50`)**: `Modal` cần đứng ở tầng riêng `z-[80]` (Toast `z-[90]`, RouteProgressBar `z-[95]`) để không bao giờ tranh chấp với Drawer/Dropdown.

#### P3 — Nhẹ (Tính nhất quán UI/Copy)
11. **[P3-01] `AuthModal.tsx:32` dùng `max-h-[90vh]` thay vì `max-h-[90dvh]`**: Có thể bị cắt nút dưới cùng trên mobile browser có thanh địa chỉ động.
12. **[P3-02] Lỗi hiển thị màu/enum chưa chuẩn**: `holdMessage` thành công tô đỏ (`BookingPage.tsx:22`), trạng thái `EXPIRED`/`CANCELLED` in tiếng Anh (`Step4Checkout.tsx:27`, `useBookingFlowSync.ts:110`), form Admin tô lỗi màu xanh (`AdminShowtimeForm.tsx:52`, `AdminVoucherPanel.tsx:46`), `AuthModal` chưa báo chào mừng `+20 Stars` khi đăng ký thành công.
13. **[P3-03] Chưa có Toast dùng chung cho thao tác ngắn**: Copy nội dung CK, lưu hồ sơ, áp voucher, bật/tắt voucher Admin.

---

## 4. Kế Hoạch Nâng Cấp Khuyến Nghị (Tuân Thủ `AGENTS.md`: `.tsx <= 150`, `.ts <= 120`)

Tất cả module phản hồi dùng chung đặt trong `src/shared/feedback/` (đảm bảo hướng import 1 chiều `app -> pages -> features -> shared`):

1. **Nâng cấp `src/shared/ui/Modal.tsx`** (~135 dòng):
   - Nâng lên `z-[80]`; thêm props `role?: 'dialog' | 'alertdialog'`, `dismissible?: boolean`, `isBusy?: boolean`, `description?: string`.
   - Tự sinh `useId()` gắn `aria-labelledby` (khi có `title`) và `aria-describedby` (khi có `description`).
   - Nâng vùng chạm nút `X` lên tối thiểu `min-h-10 min-w-10` (`40×40px`).
2. **Tạo tầng Feedback dùng chung `src/shared/feedback/`**:
   - `src/shared/feedback/errorMapper.ts` (<= 110 dòng): map tập trung toàn bộ mã lỗi backend (`UNAUTHORIZED`, `CSRF_FORBIDDEN`, `RATE_LIMITED` + `retryAfterSeconds`, `SEAT_UNAVAILABLE`, `SHOWTIME_CLOSED`, `ACTIVE_PENDING_BOOKING`, `PHONE_EXISTS`, `EMAIL_EXISTS`, `ALREADY_CHECKED_IN`, network `Failed to fetch`) sang thông điệp tiếng Việt chuẩn.
   - `src/shared/feedback/feedbackStore.ts` (<= 95 dòng): Zustand store quản lý:
     - `toasts[]` (tối đa 3 toast, auto-dismiss 3000ms, `aria-live="polite"`).
     - `dialog` (ConfirmDialog / HardStopDialog toàn cục, hỗ trợ `dismissible`, `isBusy`, `confirmText`, `cancelText`, `tone: 'danger' | 'warning' | 'info' | 'success'`).
     - `sessionAlertOpen` (cờ deduplicate để 3 API cùng trả `401`/`403 CSRF`/`429` chỉ mở 1 modal duy nhất).
   - `src/shared/feedback/ToastViewport.tsx` (<= 70 dòng): render toast góc phải dưới Desktop / trên cùng Mobile ở `z-[90]`.
   - `src/shared/feedback/FeedbackDialogHost.tsx` (<= 110 dòng): render Confirm / HardStop modal qua `Modal` (`z-[80]`), mount 1 lần trong `MainLayout.tsx`.
   - `src/shared/feedback/index.ts`: public barrel export.
3. **Cập nhật `src/shared/api/httpClient.ts`** (<= 90 dòng):
   - Đọc thêm `Retry-After` header từ response gắn vào `ApiError.retryAfterSeconds`.
   - Bắt `TypeError` (mất mạng) ném `ApiError(0, 'Mất kết nối mạng...', 'NETWORK_ERROR')`.
4. **Điểm nối vào các Feature (không phình dòng file)**:
   - **`AuthModal.tsx`**: thêm `useEffect(() => { if (!isAuthModalOpen) reset(); }, [isAuthModalOpen])`, đổi `max-h-[90dvh]`, hiện toast chào mừng `+20 Stars` sau khi đăng ký thành công.
   - **`Step4Checkout.tsx` & `BookingPage.tsx`**:
     - Bấm *Hủy đơn & Chọn lại* → mở Modal #1 xác nhận + cảnh báo *"Không hủy nếu bạn đã chuyển khoản"*.
     - Hết giờ giữ ghế / `EXPIRED` / `SHOWTIME_CLOSED` → mở Modal #2 Hard Stop (`dismissible={false}`, ẩn QR ngay) trước khi đưa về chọn ghế/suất.
     - `409 ACTIVE_PENDING_BOOKING` → mở Modal #3 với đủ 2 nút *Tiếp tục thanh toán đơn cũ* (`/booking?code=...`) và *Hủy đơn cũ để đặt mới*.
     - `409 SEAT_UNAVAILABLE` → tự `invalidateQueries(['showtime-seats'])` + bỏ chọn ghế trùng + báo rõ; poll lỗi mạng `>= 3` nhịp liên tiếp hiện banner/modal mất kết nối nhưng giữ nguyên `?code=`.
   - **`AdminPaymentAlertsPanel.tsx` & `AdminVoucherPanel.tsx`**:
     - Bấm *Hoàn tiền* (`markRefunded: true`) → mở Modal #7 yêu cầu xác nhận rõ tác động hủy ghế + thu hồi Stars và ghi chú `>= 3` ký tự; hiện toast khi thành công/thất bại.
     - Toggle voucher & tạo suất chiếu/voucher → hiện toast thành công/lỗi rõ màu thay vì text xanh chung.
   - **Dọn chuẩn Z-Index**: đổi `HeaderSearch.tsx` từ `z-[60]` về `z-50`, `Modal.tsx` lên `z-[80]`, `ToastViewport` ở `z-[90]`, `RouteProgressBar` ở `z-[95]`.
