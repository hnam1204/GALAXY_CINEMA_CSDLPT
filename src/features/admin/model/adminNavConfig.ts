import {
  AlertTriangle, BarChart3, Building2, CalendarDays, FileSearch,
  Film, LayoutDashboard, Newspaper, QrCode, ReceiptText, Sliders, Users, Webhook,
} from 'lucide-react';

export interface AdminNavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: 'TỔNG QUAN',
    items: [
      { to: '/admin/dashboard', label: 'Tổng quan Cinema', icon: LayoutDashboard },
    ],
  },
  {
    label: 'DANH MỤC & SẢN PHẨM',
    items: [
      { to: '/admin/movies', label: 'Phim', icon: Film, adminOnly: true },
      { to: '/admin/cinemas', label: 'Cụm rạp & Phòng', icon: Building2, adminOnly: true },
      { to: '/admin/showtimes', label: 'Lịch chiếu', icon: CalendarDays },
      { to: '/admin/catalog', label: 'Combo & Voucher', icon: Sliders, adminOnly: true },
    ],
  },
  {
    label: 'VẬN HÀNH & DOANH THU',
    items: [
      { to: '/admin/orders', label: 'Đơn hàng', icon: ReceiptText },
      { to: '/admin/checkin', label: 'Soát vé QR', icon: QrCode },
      { to: '/admin/alerts', label: 'Cảnh báo thanh toán', icon: AlertTriangle },
      { to: '/admin/revenue', label: 'Doanh thu', icon: BarChart3, adminOnly: true },
    ],
  },
  {
    label: 'THÀNH VIÊN & NỘI DUNG',
    items: [
      { to: '/admin/users', label: 'Thành viên & Nhân sự', icon: Users, adminOnly: true },
      { to: '/admin/cms', label: 'Nội dung CMS', icon: Newspaper, adminOnly: true },
    ],
  },
  {
    label: 'GIÁM SÁT',
    items: [
      { to: '/admin/webhooks', label: 'Nhật ký Webhook', icon: Webhook, adminOnly: true },
      { to: '/admin/audit', label: 'Nhật ký Audit', icon: FileSearch, adminOnly: true },
    ],
  },
];

export function resolveAdminBreadcrumb(pathname: string): { group: string; page: string } {
  for (const group of ADMIN_NAV_GROUPS) {
    const found = group.items.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
    if (found) return { group: group.label, page: found.label };
  }
  return { group: 'TỔNG QUAN', page: 'Tổng quan Cinema' };
}
