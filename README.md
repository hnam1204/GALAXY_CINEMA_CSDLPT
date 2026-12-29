# Galaxy Cinema Clone

Website đặt vé xem phim phong cách Galaxy Cinema (`galaxycine.vn`), xây dựng theo kiến trúc **Feature-Based Modular**, tối ưu tốc độ tải và deploy tự động từ GitHub lên **Cloudflare Pages**.

## Tech Stack
- **Core**: Vite + React + TypeScript
- **Routing**: React Router (lazy-load theo route)
- **State**: Zustand (client/booking state) + TanStack Query (server/cache state)
- **Styling**: Tailwind CSS + CSS Design Tokens
- **Deploy**: Cloudflare Pages (+ Pages Functions khi mở rộng backend)

## Cấu trúc thư mục
```text
├── public/                 # _redirects, _headers, robots.txt, static assets
├── functions/              # Cloudflare Pages Functions (/api/*)
├── docs/                   # Tài liệu kiến trúc & quy chuẩn dự án
│   ├── ARCHITECTURE.md     # Thiết kế module & luồng phụ thuộc
│   ├── CODING_RULES.md     # Quy tắc tách file, naming, TypeScript, state
│   └── PERFORMANCE_DEPLOY.md # Tối ưu bundle, media & cấu hình CF Pages
├── src/
│   ├── app/                # Entry, router, layouts, global providers
│   ├── pages/              # Page wrappers (lắp ghép features)
│   ├── features/           # Các module nghiệp vụ độc lập
│   └── shared/             # UI primitives, api client, mocks, lib, config
└── AGENTS.md               # Quy tắc bắt buộc cho AI / Contributor
```

## Tài liệu quy chuẩn
- [AGENTS.md](./AGENTS.md) — Checklist ngắn gọn trước khi code.
- [docs/SYSTEM_OVERVIEW.md](./docs/SYSTEM_OVERVIEW.md) — Bản đồ toàn bộ hệ thống hiện tại dành cho AI Agent.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Chi tiết phân rã domain và ranh giới module.
- [docs/CODING_RULES.md](./docs/CODING_RULES.md) — Quy tắc viết code, tách file, quản lý state.
- [docs/PERFORMANCE_DEPLOY.md](./docs/PERFORMANCE_DEPLOY.md) — Tối ưu hiệu năng và deploy Cloudflare Pages.

## Lệnh cơ bản
```bash
npm install
npm run dev       # Chạy local dev server
npm run build     # Build static ra dist/
npm run preview   # Xem trước bản build production
```
