# Tài liệu Tổng quan Hệ thống (System Overview — Production Ready)

Hệ thống **Galaxy Cinema Clone** đã hoàn thiện đầy đủ 5 Phase: Frontend Modular + Cloudflare D1 + Auth PBKDF2/Cookie + Booking Atomic/SePay VietQR + Admin Portal/QR Check-in.

## 1. Bản đồ Route (`src/app/router.tsx`)
Mọi page đều dùng `React.lazy()` + `Suspense` (`<GalaxyLoader />`):
- `/` (`HomePage`): Hero Carousel, Quick Booking 4 bước, Phim Đang chiếu/Sắp chiếu/IMAX, Góc điện ảnh, Tin khuyến mãi, App Download, SEO About.
- `/phim-dang-chieu`, `/phim-sap-chieu` (`MoviesListPage`): Danh sách phim đầy đủ (hỗ trợ `?tab=imax`).
- `/dat-ve/:slug` (`MovieDetailPage`): Backdrop, Trailer modal, mô tả phim đã sanitize bằng `DOMPurify`, lịch chiếu `ShowtimeSelector`.
- `/rap-gia-ve` (`CinemasPage`): Lịch chiếu & bảng giá theo cụm rạp.
- `/khuyen-mai`, `/khuyen-mai/:slug` (`PromotionsPage`, `PromoDetailPage`).
- `/binh-luan-phim`, `/binh-luan-phim/:slug` (`ReviewsPage`, `ArticleDetailPage`).
- `/booking` (`BookingPage`): Luồng đặt vé 5 bước nối thẳng API D1 (`seat_holds` -> `quote` -> `bookings` -> VietQR SePay + poll 3s -> `<QRCodeSVG />`).
- `/tai-khoan` (`MemberPage`): Hồ sơ cá nhân (`PATCH /api/member/profile`), lịch sử vé QR thật, bảng lịch sử `stars_ledger`.
- `/admin` (`AdminPage`, chunk tách riêng): Bảo vệ RBAC (`ADMIN`/`STAFF`), gồm KPI Dashboard, Soát vé QR (`POST /api/admin/checkin`), Quản lý suất chiếu & Voucher.

## 2. Bản đồ API (`functions/api/`)
- **Catalog & Content**: `GET /api/health`, `/api/movies`, `/api/movies/:slug`, `/api/cinemas`, `/api/showtimes`, `/api/combos`, `/api/banners`, `/api/promotions`, `/api/articles`.
- **Auth & Member**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `GET /api/member/tickets`, `GET /api/member/stars-history`, `PATCH /api/member/profile`.
- **Seats & Booking**: `GET /api/showtimes/:id/seats`, `POST /api/showtimes/:id/seats/hold`, `DELETE /api/showtimes/:id/seats/hold`, `POST /api/bookings/quote`, `POST /api/bookings`, `GET /api/bookings/:code/status`, `GET /api/bookings/:code`.
- **Payment Webhook**: `POST /api/webhooks/sepay` (`Authorization: Apikey <SEPAY_WEBHOOK_SECRET>`, idempotent theo `sepay_tx_id`).
- **Admin & Check-in**: `GET /api/admin/stats`, `POST /api/admin/checkin`, `GET/POST /api/admin/movies`, `POST /api/admin/showtimes`, `GET/POST /api/admin/vouchers`, `PATCH /api/admin/vouchers/:code`.

## 3. Bảo mật & Hiệu năng
- `public/_headers`: CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` + cache immutable cho `/assets/*`.
- `DOMPurify` lọc HTML động; PBKDF2 `100_000` iterations; HttpOnly cookie session; HMAC-SHA256 QR token; constant-time comparison cho password, QR và SePay API key.
