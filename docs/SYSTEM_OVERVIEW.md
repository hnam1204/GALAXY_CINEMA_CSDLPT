# Tài liệu Tổng quan Hệ thống (System Overview — Production Ready)

Hệ thống **Galaxy Cinema Clone** hoàn thiện đầy đủ 5 Phase lõi cùng 3 Đợt Nâng cấp A–C (Chuẩn hóa nghiệp vụ G-Star/Stars, Visual Parity `galaxycine.vn`, Trang Chi Tiết Rạp `/rap-gia-ve/:slug` + Google Maps, `/u22`, `/hoi-dap`, Footer 3 tầng).

## 1. Bản đồ Route (`src/app/router.tsx`)
Mọi page đều dùng `React.lazy()` + `Suspense` (`<GalaxyLoader />`):
- `/` (`HomePage`): Hero Carousel (peek desktop), Quick Booking 4 bước (`>= 1200px`), Phim Đang chiếu/Sắp chiếu/IMAX, Góc điện ảnh, Tin khuyến mãi, App Download, SEO About.
- `/phim-dang-chieu`, `/phim-sap-chieu` (`MoviesListPage`): Danh sách phim đầy đủ (hỗ trợ `?tab=imax`).
- `/dat-ve/:slug` (`MovieDetailPage`): Backdrop + nút Play `64×64`, Poster overlap, Trailer modal Lite YouTube, mô tả đã sanitize bằng `DOMPurify`, lịch chiếu `ShowtimeSelector`.
- `/rap-gia-ve` & `/rap-gia-ve/:slug` (`CinemasPage`): Gallery banner rạp, breadcrumb + chuyển nhanh vùng/rạp, lịch chiếu thật tại rạp, bảng giá 2 tab (`2D/Standard` & `IMAX/Phòng đặc biệt`), Google Maps `<iframe>` động.
- `/u22` (`U22Page`): Thể lệ và bảng giá ưu đãi thành viên U22 / CineG.
- `/hoi-dap` (`FaqPage`): Accordion FAQ 4 nhóm + các mục neo chính sách (`#gioi-thieu`, `#thoa-thuan`, `#quy-che`, `#bao-mat`).
- `/khuyen-mai`, `/khuyen-mai/:slug` (`PromotionsPage`, `PromoDetailPage`).
- `/binh-luan-phim`, `/binh-luan-phim/:slug` (`ReviewsPage`, `ArticleDetailPage`).
- `/booking` (`BookingPage`): Luồng đặt vé 5 bước nối thẳng API D1 (`seat_holds` + Guest auto-continue -> `quote` Stars linh hoạt `20–100` -> `bookings` Chuyển Khoản Ngân Hàng VietQR SePay + poll 3s -> `<QRCodeSVG />`).
- `/tai-khoan` (`MemberPage`): Hồ sơ cá nhân (họ tên, SĐT unique, giới tính, ngày sinh), lịch sử vé QR thật, tiến độ hạng thẻ (`Star` 3% / `G-Star` 5% / `X-Star` 7%) & bảng lịch sử `stars_ledger` kèm hạn dùng `31/12`.
- `/admin` (`AdminPage`, chunk tách riêng): Bảo vệ RBAC (`ADMIN`/`STAFF`), KPI Dashboard, Hàng đợi cảnh báo SePay, Soát vé QR (`POST /api/admin/checkin`), Quản lý suất chiếu & Voucher.

## 2. Bản đồ API (`functions/api/`)
- **Catalog & Content**: `GET /api/health`, `/api/movies` (hỗ trợ `?tab=` và `?q=` tìm không dấu/có dấu), `/api/movies/:slug`, `/api/cinemas`, `/api/showtimes`, `/api/combos`, `/api/banners`, `/api/promotions`, `/api/articles`.
- **Auth & Member**: `POST /api/auth/register` (8 trường + `acceptTerms`, unique email & phone), `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `GET /api/member/tickets`, `GET /api/member/stars-history`, `PATCH /api/member/profile`.
- **Seats & Booking**: `GET /api/showtimes/:id/seats`, `POST /api/showtimes/:id/seats/hold`, `DELETE /api/showtimes/:id/seats/hold`, `POST /api/bookings/quote`, `POST /api/bookings`, `POST /api/bookings/:code/cancel`, `GET /api/bookings/:code/status`, `GET /api/bookings/:code`.
- **Payment Webhook**: `POST /api/webhooks/sepay` (`Authorization: Apikey <SEPAY_WEBHOOK_SECRET>`, idempotent theo `sepay_tx_id`, cộng Stars theo `%` hạng thẻ).
- **Admin & Check-in**: `GET /api/admin/stats`, `POST /api/admin/checkin`, `GET/POST /api/admin/movies`, `POST /api/admin/showtimes`, `GET/POST/PATCH /api/admin/vouchers`, `GET/PATCH /api/admin/payments/alerts`.

## 3. Bảo mật & Hiệu năng
- `public/_headers`: CSP (cho phép YouTube & Google Maps `frame-src`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` + cache immutable cho `/assets/*`.
- `DOMPurify` lọc HTML động; PBKDF2 `100_000` iterations; HttpOnly cookie session; HMAC-SHA256 QR token; constant-time comparison cho password, QR và SePay API key.

### SPA fallback trên Cloudflare Pages

`wrangler.jsonc` đặt `assets.not_found_handling` là `single-page-application`. Kiểm chứng local dùng `wrangler pages dev dist --port 8788` hoặc worker dev tương đương, trong đó các request trực tiếp tới `/booking`, `/dat-ve/david`, `/rap-gia-ve/galaxy-nguyen-du` và `/admin` đều trả HTML SPA với HTTP 200. Không thêm `public/_redirects` vì Wrangler có thể cảnh báo vòng lặp vô hạn.
