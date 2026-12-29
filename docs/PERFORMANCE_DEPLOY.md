# Tối ưu hiệu năng & Deploy Cloudflare Pages

## 1. Tối ưu Bundle & Code Splitting
- **Route-level Lazy Loading**: Dùng `React.lazy()` + `Suspense` cho tất cả các trang trong `src/app/router.tsx`. Người dùng vào Trang chủ không tải JS của trang Chọn ghế hay Thanh toán.
- **Manual Chunks (`vite.config.ts`)**:
  - `vendor-react`: `react`, `react-dom`, `react-router-dom`
  - `vendor-query`: `@tanstack/react-query`
  - `vendor-icons`: `lucide-react`
- **Tree-shaking**: Import đích danh icon/hàm (`import { Ticket } from 'lucide-react'`), không import nguyên thư viện lớn kiểu `lodash`.

## 2. Tối ưu Media & UI
- **Định dạng ảnh**: Dùng `.webp` hoặc `.avif`. Banner chính đặt `fetchpriority="high"`, các poster phim dùng `loading="lazy"` và `decoding="async"`.
- **Chống nhảy layout (CLS)**: Luôn khóa khung ảnh bằng Tailwind (`aspect-[2/3]` cho poster, `aspect-[16/9]` cho banner).
- **Lite Trailer Embed**: Trang chi tiết phim chỉ render ảnh thumbnail + nút Play; chỉ khởi tạo `<iframe>` YouTube khi người dùng bấm xem trailer.

## 3. Cấu hình Cloudflare Pages
Đặt 2 file sau trong thư mục `public/` để tự động copy vào `dist/` khi build:

### `public/_redirects`
Đảm bảo reload trang ở mọi route SPA không bị 404:
```text
/* /index.html 200
```

### `public/_headers`
Bật cache dài hạn cho file đã hash và chống cache cho `index.html`:
```text
/index.html
  Cache-Control: public, max-age=0, must-revalidate

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

## 4. Thông số Build trên Cloudflare Dashboard
- **Production branch**: `main`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment variables**: `NODE_VERSION = 20` (hoặc `22`)
- **Preview Deployments**: Bật cho mọi Pull Request để test giao diện trước khi merge vào `main`.
