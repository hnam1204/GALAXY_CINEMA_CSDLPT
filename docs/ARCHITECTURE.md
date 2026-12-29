# Kiến trúc hệ thống (Architecture)

Dự án áp dụng **Feature-Based Modular Architecture** kết hợp **Cloudflare Pages Functions (Hono) + Cloudflare D1 (SQLite)** theo kiến trúc full-stack serverless trên Edge.

## 1. Các tầng Frontend (`src/`)

| Tầng | Đường dẫn | Trách nhiệm |
|---|---|---|
| **App** | `src/app/` | Entry, `React.lazy` Router, QueryClient, `MainLayout` (`Header`, `Footer`, `AuthModal`) |
| **Pages** | `src/pages/` | Wrapper cho từng URL (`/`, `/dat-ve/:slug`, `/booking`, `/tai-khoan`, `/admin`, ...), gọi `useDocumentMeta` |
| **Features** | `src/features/` | 8 module nghiệp vụ độc lập: `hero-banner`, `quick-booking`, `movie-catalog`, `showtime`, `editorial-home`, `booking-flow`, `auth`, `admin` |
| **Shared** | `src/shared/` | `httpClient` (`credentials: 'include'`), UI primitives, `seatRules`, `sanitizeHtml`, `useDocumentMeta`, design tokens |

Ràng buộc import 1 chiều bắt buộc:
```text
app -> pages -> features -> shared
```

## 2. Kiến trúc Backend (`functions/api/`)
- **Router chính**: `functions/api/[[route]].ts` (Hono `.basePath('/api')`).
- **Middleware**: `requireAuth`, `optionalAuth`, `requireRole(['ADMIN', 'STAFF'])` (`functions/api/middleware/auth.ts`).
- **Security & Crypto**:
  - `lib/crypto.ts`: Web Crypto `PBKDF2` (`SHA-256`, `100_000` vòng) + constant-time compare + `SHA-256` token hash.
  - `lib/cookie.ts`: HttpOnly cookie `glx_session` (`SameSite=Lax`, tự bật `Secure` trên HTTPS).
  - `lib/qrSigner.ts`: Ký và xác thực vé QR bằng `HMAC-SHA256`.
  - `lib/bookingPricing.ts`: Tính giá ghế/combo/voucher/Stars hoàn toàn phía server.
- **Database (`migrations/0001..0004`)**:
  - `movies`, `cinemas`, `rooms`, `showtimes`, `combos`, `promotions`, `articles`, `banners`.
  - `users`, `sessions`, `stars_ledger` (ledger tính số dư động bằng `SUM(delta)` + `idempotency_key`).
  - `seat_holds` (`UNIQUE(showtime_id, seat_code)` khóa ghế atomic 8 phút), `bookings` (kèm `checked_in_at`, `checked_in_by`), `booking_seats`, `booking_combos`, `vouchers`, `payment_transactions`.
