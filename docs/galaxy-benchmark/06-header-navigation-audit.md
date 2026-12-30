# Audit Chuyên Sâu Thanh Điều Hướng (Header & Navigation)

Ngày quét: `2026-12-30` · Phương pháp: Playwright Chromium + `window.getComputedStyle()` + `getBoundingClientRect()` trên cả `https://www.galaxycine.vn/` và `http://localhost:5173` tại 4 viewport (`1440×900`, `1280×800`, `1024×768`, `390×844`) + touch emulation (`768×1024`, `390×844`).

---

## 1. Bảng Thông Số CSS & Animation Chuẩn Đo Được Từ `https://www.galaxycine.vn/`

### 1.1 Khung Header & Breakpoint Responsive
| Thành phần | Giá trị đo thực tế (`galaxycine.vn`) |
|---|---|
| `<header>` Desktop (`>= 1390px`) | `position: static`, `height: 114.088px`, `bg: #FFFFFF`, `padding: 12px 0 8px`, `box-shadow: none`, `border-bottom: 0` |
| Container nội bộ Desktop | `max-w-screen-xl` (`1280px`), `height: 94.088px` |
| Breakpoint Desktop ↔ Mobile | **`@media (min-width: 1390px)`** (`<= 1389px` chuyển sang Mobile Top Bar + Right Drawer) |
| Top Bar Tablet/Mobile (`<= 1389px`) | `height: 80px`, `padding: 20px 0 8px`, hiển thị 4 mục: Logo, `Mua Vé`, `Đăng Nhập`, Hamburger |
| Nav item chuẩn Desktop | `font-size: 14px`, `font-weight: 400`, `line-height: 21px`, `color: #4A4A4A` → hover `#F97316`, `px-3 py-7` (`height: 77px`), `transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1)` |

### 1.2 Thông Số Từng Loại Dropdown / Mega Menu & Hover Bridge
| Loại Menu | Kích thước (`w × h` / `max-h`) | Vị trí & Hover Bridge | Chrome (`radius`, `shadow`, `z-index`) | Trạng thái Item Hover & Animation |
|---|---|---|---|---|
| **Phim Mega Menu** (3 tầng × 4 poster) | `w: 693.6px`, `min-w: 250px`, `h: 996.2px`, `padding: 16px 24px` | `absolute; top: 65px; left: -45px` (chồng dọc `12px` lên trigger `py-7` cao `77px` để chống rớt chuột) | `radius: 4px`, `bg: #FFF`, `border: 0.8px solid #FFF`, `z-index: 800`, `shadow: 0 6px 16px rgba(0,0,0,.08), 0 3px 6px -4px rgba(0,0,0,.12), 0 9px 28px 8px rgba(0,0,0,.05)` | 3 khối `PHIM ĐANG CHIẾU`, `PHIM SẮP CHIẾU`, `PHIM IMAX`; poster `140×200`; `hidden group-hover:md:block` |
| **Dropdown đơn** (`CineTag#`, `Góc Điện Ảnh`, `Sự Kiện`) | `w: 200px`, `min-w: 200px`, `padding: 0`, `text-align: center` | `absolute; top: 65px; left: -45px` (`12px` overlap) | Cùng chrome chuẩn, `z-index: 800` | Default: `14px/21px #000`, `py-2`. Hover: `color: #F26B38`, `bg: rgba(251,119,11,0.1)`, `border-left: 4px solid #FD841F`, `padding-left: 2px`, `transition: all 300ms` |
| **Rạp/Giá Vé (2 cột)** | Tổng `501.6 × 529.6px`; Trái `min-w: 220px`, Phải `min-w: 280px max-w: 560px`; `max-h: 80vh` (`overflow-y: auto`) | `absolute; top: 65px; left: -45px`; ngăn cách `border-right: 0.8px solid #D0D0D0` | Cùng chrome chuẩn, `z-index: 800` | Trái + Phải đều có `border-left: 4px solid transparent` → active/hover `border-left: #FD841F`, `bg: rgba(251,119,11,0.1)`, `color: #F26B38`, `transition: all 300ms` |
| **G-Star Mega Menu** (4 cột) | `min-w: 850px`, `h: 222.6px`, `padding: 16px 24px` | `absolute; top: 80px; right: 0` | Cùng chrome chuẩn, `z-index: 400` | 4 cột: `Thể lệ`, `Quyền lợi`, `Hướng dẫn`, `Đăng Ký Thành Viên G-star` |
| **Header Search** | Mở: `w: 224px × h: 32px` → Focus: **`w: 500px`** (`padding: 0 12px`, `radius: 6px`) | `position: absolute; -bottom-[30%]; left: 10%; z-index: 400` (nổi ngoài luồng flex, không đẩy nav) | `bg: #FFF`, `drop-shadow(0 25px 25px rgba(0,0,0,.15))` | `transition: all 0.7s cubic-bezier(0.4, 0, 0.2, 1)`; không có live dropdown autocomplete (submit bằng Enter) |
| **Mobile Drawer** | Mobile: `w: 287px`, Tablet `md:`: `w: 346px`, `h: 100%` | `fixed right-0 top-0`, `z-index: 1030`; backdrop `#343A40` `opacity: 0.6` (`z-index: 1020`) | `bg: #FFF`, `transition: 0.5s cubic-bezier(0.4, 0, 0.2, 1)` | Exclusive single-open accordion (mở mục mới tự đóng mục cũ); mục mở sáng `#F58020`; chevron không xoay; không khóa cuộn `body` |

---

## 2. Bảng Đối Chiếu Từng Mục Header (`galaxycine.vn` vs `localhost:5173`)

| Mục Header | `galaxycine.vn` (Mục con & Route đích) | `localhost:5173` (Hiện trạng) | Trạng thái Active & Đánh giá |
|---|---|---|---|
| **Logo** | `/` (`115×60` desktop, `77×40` mobile) | `/` (`h-9 lg:h-12`) | Khớp tốt |
| **★ Mua Vé** | `/booking/` (`112×36` desktop, `84×27` mobile) | `/booking` (`h-8 lg:h-9`) | Khớp tốt |
| **Phim ⌄** | Mega Menu 3 tầng: `/phim-dang-chieu/`, `/phim-sap-chieu/`, `/phim-imax/` | Mega Menu 3 tầng (`HeaderMegaMenu.tsx`): `/phim-dang-chieu`, `/phim-sap-chieu`, `/phim-dang-chieu?tab=imax` | Khớp cấu trúc; thiếu `focus-within` & active state |
| **CineTag# ⌄** | Dropdown 4 mục (`/product-category/movie-verse/`, `fan-wibu`, `inner-child`, `he-da-sac`) | **Không có** | Thiếu (hàng hóa/merchandise, ưu tiên thấp nếu không bán hàng) |
| **Góc Điện Ảnh ⌄** | Dropdown 5 mục: `Thể Loại Phim` (`/dien-anh/`), `Diễn Viên` (`/dien-vien/`), `Đạo Diễn` (`/dao-dien/`), `Bình Luận Phim` (`/binh-luan-phim/`), `Blog Điện Ảnh` (`/movie-blog/`) | **Có mũi tên `⌄` nhưng KHÔNG có dropdown** — chỉ là link đơn tới `/binh-luan-phim` (`Header.tsx:44`) | **Lệch UX (HIGH)**: mũi tên giả gây hiểu nhầm |
| **Sự Kiện ⌄** | Dropdown 2 mục: `Ưu đãi` (`/khuyen-mai/`), `Phim Hay Tháng` (`/phim-hay/`) | **Có mũi tên `⌄` nhưng KHÔNG có dropdown** — chỉ là link đơn tới `/khuyen-mai` (`Header.tsx:47`) | **Lệch UX (HIGH)**: mũi tên giả gây hiểu nhầm |
| **Rạp/Giá Vé ⌄** | 2 cột: 7 vùng (trái) + danh sách rạp (phải) → `/rap-gia-ve/:slug/` | 2 cột (`HeaderCinemaMegaMenu.tsx`): vùng + rạp → `/rap-gia-ve/:slug` | Khớp luồng; thiếu `border-l-4` hover & `focus-within` |
| **Rạp Đặc Biệt** | `/rap-gia-ve/premium-hall/` (trang showcase phòng chiếu cao cấp IMAX/Dolby/Onyx) | `/rap-gia-ve?special=1` → **bị redirect về rạp đầu tiên** (`/rap-gia-ve/galaxy-nguyen-du`) | **Lỗi route (HIGH)**: mất ngữ cảnh Rạp Đặc Biệt |
| **CiNEG (U22)** | `/u22/` (`u22-cineg-icon.webp`) | `/u22` (`U22Page.tsx`) | Khớp tốt |
| **Tìm kiếm** | Input nổi `position: absolute` (`224px → 500px`), Enter tìm kiếm | Input inline trong flex (`HeaderSearch.tsx`) + **live autocomplete dropdown** nối `GET /api/movies?q=...` | Tìm kiếm tốt hơn bản gốc, nhưng đặt trong luồng flex làm xô lệch nav khi mở |
| **Đăng Nhập / User** | Modal đăng nhập; khi login hiện menu thành viên | `UserMenuDropdown.tsx`: hiện trên cả Mobile & Desktop, có link `/tai-khoan`, `/admin` | Tốt; thiếu `focus-within` & click toggle trên touch |
| **G-Star** | Mega Menu 4 cột (`Thể lệ`, `Quyền lợi`, `Hướng dẫn`, `Đăng ký`) | Nút đơn `GStarBadge` mở modal đăng ký (`hidden xl:block`) | Chưa có dropdown giới thiệu quyền lợi G-Star |

---

## 3. Kết Quả Đo Thực Tế Trên `localhost:5173` Theo 4 Viewport

| Viewport | Header Height | `overflowX` | Nav Wrapped | `Phim` Dropdown Rect (`left..right`, `bottom`) | `Rạp/Giá Vé` Rect (`left..right`, `bottom`) | Ghi chú thực tế |
|---|---|---|---|---|---|---|
| `1440×900` | `115px` | `0px` | Không (`1` dòng) | `242..1002`, `bottom: 795` (không tràn) | `540..1100`, `bottom: 287` (không tràn) | Tên user dài không vỡ hàng |
| `1280×800` | `115px` | `0px` | Không (`1` dòng) | `162..922`, `bottom: 717` (không tràn) | `396..956`, `bottom: 287` (không tràn) | `z-index: 50` nằm trên `QuickBookingBar` (`z-30`) |
| `1024×768` | `115px` | `0px` | Không (`1` dòng) | `86..846`, `bottom: 692` (sát đáy `768px`) | `320..880`, `bottom: 287` (không tràn) | Nav khá chặt; nếu mở `HeaderSearch` (`w-[360px]`) sẽ ép nav |
| `768×1024` (touch) | `81px` | **`+38px`** | Mobile Top Bar | Drawer `left: 481, right: 768, w: 287` | — | **Bị tràn ngang `+38px`**; `bodyOverflow: hidden auto` |
| `390×844` (touch) | `81px` | `0px` | Mobile Top Bar | Drawer `left: 103, right: 390, w: 287` | — | Không tràn ngang; `bodyOverflow: hidden auto` |

---

## 4. Danh Sách Toàn Bộ Lỗi Phát Hiện Trên `localhost:5173`

### [HIGH]
1. **Mũi tên `⌄` giả trên `Góc Điện Ảnh` và `Sự Kiện` (không có dropdown khi hover)**
   - Vị trí: [Header.tsx:44-49](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/Header.tsx#L44-L49)
   - Viewport: `1440×900`, `1280×800`, `1024×768`.
   - Chi tiết: Cả 2 mục đều render `<ChevronDown />` nhưng không bọc trong `div.group` và không có panel mục con nào (`gocDienAnhHasSub: false`, `suKienHasSub: false`).
2. **Liên kết `Rạp Đặc Biệt` (`/rap-gia-ve?special=1`) bị redirect mất ngữ cảnh**
   - Vị trí: [Header.tsx:58-60](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/Header.tsx#L58-L60), [CinemasPage.tsx:41-46](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/pages/CinemasPage.tsx#L41-L46)
   - Viewport: Tất cả viewport.
   - Chi tiết: `CinemasPage` không xử lý `?special=1` mà tự `replace` sang `/rap-gia-ve/<rạp-đầu-tiên>`, không có trang/chế độ hiển thị phòng chiếu cao cấp như `/rap-gia-ve/premium-hall/` trên `galaxycine.vn`.
3. **Tràn ngang `+38px` trên Tablet `768×1024` (touch)**
   - Vị trí: Layout trang chủ / Header ở breakpoint `md` (`768px`) khi đo `document.documentElement.scrollWidth - window.innerWidth === 38`.
   - Viewport: `768×1024`.

### [MEDIUM]
4. **Thiếu Active State (`#F58020`) cho mục cha tương ứng với route hiện tại**
   - Vị trí: [Header.tsx:36-64](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/Header.tsx#L36-L64)
   - Viewport: `1440×900`, `1280×800`, `1024×768`.
   - Chi tiết: Khi truy cập `/khuyen-mai`, `Sự Kiện` vẫn giữ màu `rgb(74, 74, 74)`. Tương tự với `Phim`, `Góc Điện Ảnh`, `Rạp/Giá Vé`.
5. **Thiếu Keyboard Accessibility (`focus-within`, `aria-haspopup`, `aria-expanded`) cho toàn bộ Hover Dropdowns**
   - Vị trí: [HeaderMegaMenu.tsx:40](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderMegaMenu.tsx#L40), [HeaderCinemaMegaMenu.tsx:12](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderCinemaMegaMenu.tsx#L12), [UserMenuDropdown.tsx:39](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/features/auth/ui/UserMenuDropdown.tsx#L39)
   - Viewport: `1440×900`, `1280×800`, `1024×768`.
   - Chi tiết: Dropdown chỉ kích hoạt bằng `group-hover:*`; nhấn `Tab` trên bàn phím không mở được menu con. Ngoài ra trên thiết bị cảm ứng (`768px`/`390px`), `UserMenuDropdown` dùng thuần `group-hover` nên chạm vào avatar dễ kẹt trạng thái hover hoặc không đóng được bằng tap ngoài.
6. **`HeaderSearch` đặt trong luồng flex gây xô lệch thanh nav khi mở rộng**
   - Vị trí: [HeaderSearch.tsx:55-86](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderSearch.tsx#L55-L86)
   - Viewport: `1280×800`, `1024×768`.
   - Chi tiết: Khi mở input (`w-56` → `focus:w-[360px] xl:focus:w-[440px]`), ô input chiếm chỗ trực tiếp trong hàng flex của `<header>` đẩy cụm `<nav>` sang trái (ở `1024px` gây chật chội). Nên đặt `position: absolute; right: 0` nổi chồng gọn như `galaxycine.vn`.
7. **`MobileDrawer` bật/tắt đột ngột, chưa khóa cuộn `body` và chưa có exclusive accordion cho các nhóm menu**
   - Vị trí: [MobileDrawer.tsx:24-109](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/MobileDrawer.tsx#L24-L109)
   - Viewport: `768×1024`, `390×844`.
   - Chi tiết: `if (!open) return null` làm drawer mất animation trượt `translate-x-full → translate-x-0`; không khóa `document.body.style.overflow = 'hidden'` khi mở; chưa gom `Phim`, `Góc Điện Ảnh`, `Sự Kiện` thành exclusive accordion giống bản gốc; trên tablet `md:` vẫn giữ rộng `287px` thay vì `346px`.

### [LOW]
8. **Thiếu viền cam trái (`border-l-4 border-[#FD841F]`) & nền `bg-[#FB770B]/10` khi hover item trong dropdown**
   - Vị trí: [HeaderCinemaMegaMenu.tsx:22-45](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderCinemaMegaMenu.tsx#L22-L45)
   - Viewport: `1440×900`, `1280×800`, `1024×768`.
9. **Chevron `⌄` không xoay mượt `180deg` khi dropdown mở**
   - Vị trí: [Header.tsx:38-55](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/Header.tsx#L38-L55)
   - Viewport: `1440×900`, `1280×800`, `1024×768`.
10. **Hover bridge của `Header.tsx` dựa vào `pt-2` mỏng (`8px`) thay vì chồng dọc an toàn như `galaxycine.vn`**
    - Vị trí: [HeaderMegaMenu.tsx:40](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderMegaMenu.tsx#L40), [HeaderCinemaMegaMenu.tsx:12](file:///d:/ĐỒ%20ÁN%20WEBSITE/GITHUB/GALAXY%20CINEMA/src/app/layouts/HeaderCinemaMegaMenu.tsx#L12)
    - Chi tiết: Đang dùng `py-4` + `pt-2`, ổn khi rê thẳng nhưng nếu thêm `group-focus-within` và mở rộng vùng đệm `pt-3` + `delay-75` sẽ chống rớt chuột hoàn hảo.

---

## 5. Kế Hoạch Kỹ Thuật Đề Xuất (Giữ Chuẩn `AGENTS.md` `.tsx <= 150` dòng)

1. **Tạo `src/app/layouts/HeaderSimpleDropdown.tsx` (~55 dòng)**:
   - Component dùng chung cho `Góc Điện Ảnh` (5 mục: Thể loại/Đang chiếu, Bình luận phim, Blog điện ảnh...) và `Sự Kiện` (2 mục: Ưu đãi `/khuyen-mai`, Phim hay `/phim-dang-chieu`).
   - Áp dụng đúng chuẩn Galaxy: `w-[200px]`, shadow chuẩn, `border-l-4 border-transparent hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38] hover:pl-0.5 transition-all duration-300`, hỗ trợ cả `group-hover` lẫn `group-focus-within`.
2. **Nâng cấp `Header.tsx` (~115 dòng)**:
   - Dùng `useLocation()` đánh dấu active `#F58020` cho mục cha (`Phim`, `Góc Điện Ảnh`, `Sự Kiện`, `Rạp/Giá Vé`, `Rạp Đặc Biệt`, `U22`).
   - Xoay icon `ChevronDown` (`transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180`).
   - Thêm route/tab riêng cho `Rạp Đặc Biệt` (ví dụ `/rap-gia-ve/premium-hall` hoặc trang `PremiumHallPage.tsx` lazy-load hiển thị IMAX/Dolby Atmos).
3. **Nâng cấp `HeaderSearch.tsx` (~115 dòng)**:
   - Chuyển ô input khi mở sang `position: absolute; right: 0; top: 100%` (hoặc phủ lên cụm phải) để **không bao giờ đẩy lệch `<nav>` ở `1024px–1280px`**.
4. **Nâng cấp `HeaderCinemaMegaMenu.tsx` & `UserMenuDropdown.tsx`**:
   - Bổ sung `border-l-4 border-[#FD841F] bg-[#FB770B]/10`, `group-focus-within:visible group-focus-within:opacity-100`, và click toggle + click-outside cho `UserMenuDropdown` để hoạt động mượt trên màn hình cảm ứng.
5. **Nâng cấp `MobileDrawer.tsx` + `MobileDrawerNav.tsx` (tách 2 file, mỗi file <= 120 dòng)**:
   - Giữ DOM mount với `translate-x-full` / `translate-x-0` (`duration-300`) để trượt mượt từ phải; khóa cuộn `document.body.style.overflow = 'hidden'` khi mở; mở rộng `md:w-[346px]`; dùng exclusive accordion cho `Phim`, `Góc Điện Ảnh`, `Sự Kiện`, `Rạp / Giá Vé`; điều tra & sửa triệt để nguyên nhân `+38px` overflow ở `768×1024`.
