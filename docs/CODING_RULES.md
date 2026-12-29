# Quy tắc lập trình (Coding Rules)

## 1. Giới hạn kích thước & Tách nhỏ file
- **Component `.tsx`**: tối đa ~150 dòng. Nếu nhiều hơn, tách phần render con thành component riêng trong cùng thư mục `ui/`.
- **Hook / Logic `.ts`**: tối đa ~120 dòng. Các hàm tính toán thuần (format tiền, tính tổng ghế, kiểm tra ghế lẻ) tách ra `lib/` để dễ viết unit test.
- **Không inline data lớn**: Không hardcode mảng phim/rạp/ghế dài trong component; đưa vào `src/shared/api/mocks/` hoặc `constants.ts`.

## 2. Quy ước đặt tên (Naming Convention)
- **Thư mục feature / shared**: `kebab-case` (ví dụ: `seat-map`, `quick-booking`).
- **Component React**: `PascalCase.tsx` (ví dụ: `MovieCard.tsx`, `SeatGrid.tsx`).
- **Hooks**: `camelCase` bắt đầu bằng `use` (ví dụ: `useSeatSelection.ts`).
- **Types / Interfaces**: `PascalCase` trong file `*.types.ts` (ví dụ: `Movie`, `SeatStatus`).
- **Constants**: `UPPER_SNAKE_CASE` cho hằng số cấu hình (ví dụ: `MAX_SEATS_PER_ORDER = 8`).

## 3. TypeScript Rules
- Bật `"strict": true` trong `tsconfig.json`.
- **Cấm `any`**: dùng `unknown` kèm type guard hoặc định nghĩa interface rõ ràng.
- Props của component luôn khai báo `interface <ComponentName>Props`.

## 4. Styling (Tailwind + Tokens)
- Khai báo bảng màu thương hiệu Galaxy (`--color-primary: #f58020`, `--color-navy: #034ea2`) trong `src/shared/styles/tokens.css`.
- Không viết inline style `style={{ ... }}` trừ các giá trị động tính bằng JS (ví dụ tọa độ/cột lưới ghế).
- Dùng helper `cn(...)` (`clsx` + `tailwind-merge`) khi gộp class điều kiện.

## 5. Xử lý lỗi & Trạng thái tải
- Mọi vùng dữ liệu bất đồng bộ đều phải có đủ 3 trạng thái: `Loading` (Skeleton), `Error` (nút thử lại), `Empty` (thông báo trống rõ ràng).
- Không để lỗi API làm crash toàn trang; bọc các route chính bằng `ErrorBoundary`.
