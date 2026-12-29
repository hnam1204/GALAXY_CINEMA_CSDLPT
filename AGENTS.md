# Project Rules (AGENTS.md)

Mọi thay đổi trong repo này phải tuân thủ các quy tắc dưới đây để giữ codebase nhẹ, tách bạch và dễ bảo trì.

## 1. Nguyên tắc tách file
- **Không god-file**: Mỗi file tối đa ~150–200 dòng. Vượt ngưỡng phải tách sub-component hoặc custom hook.
- **Đơn trách nhiệm**:
  - `ui/` chỉ chứa JSX và style, không chứa logic fetch hay tính toán phức tạp.
  - `model/` chứa types, validation, store, custom hooks (`use*.ts`).
  - `api/` chứa hàm gọi API hoặc đọc mock JSON, luôn trả về dữ liệu đã chuẩn hóa kiểu.
- **Không code trùng lặp**: Logic hoặc UI lặp lại >= 2 nơi đưa vào `src/shared/`.

## 2. Ranh giới import (1 chiều)
```text
app -> pages -> features -> shared
```
- `shared/` **không được** import từ `features/`, `pages/`, `app/`.
- `features/A` **không được** import trực tiếp file nội bộ của `features/B` — chỉ import qua `features/B/index.ts` hoặc tách phần chung xuống `shared/`.
- `pages/` chỉ lắp ghép layout và features, không giữ business logic.

## 3. State & Data
- Dùng **TanStack Query** cho dữ liệu từ server/mock (phim, rạp, suất chiếu).
- Dùng **Zustand** cho client state (ghế đang chọn, combo, bước đặt vé). Tách store theo domain, không gom 1 store tổng.
- Luôn dùng đường dẫn alias `@/` (trỏ vào `src/`).

## 4. Hiệu năng & Cloudflare Pages
- Mọi route trang con trong `src/app/router.tsx` phải dùng `React.lazy`.
- Ảnh poster/banner ưu tiên `.webp`, khai báo rõ `aspect-ratio` và `loading="lazy"` (trừ banner đầu trang).
- Không nhúng trực tiếp iframe YouTube khi mới tải trang; dùng thumbnail + click mới load iframe.
- Giữ `public/_redirects` (`/* /index.html 200`) để SPA không lỗi 404 khi reload trên Cloudflare Pages.
