import { NavLink, Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, BarChart3, Building2, CalendarDays, FileSearch, Film, LayoutDashboard, Newspaper, QrCode, ReceiptText, Sliders, Users, Webhook, X,
} from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';

interface NavGroup {
  label: string;
  items: { to: string; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Vận hành',
    items: [
      { to: '/admin/dashboard', label: 'Tổng quan KPI', icon: LayoutDashboard },
      { to: '/admin/orders', label: 'Đơn hàng', icon: ReceiptText },
      { to: '/admin/checkin', label: 'Soát vé QR', icon: QrCode },
      { to: '/admin/alerts', label: 'Cảnh báo thanh toán', icon: AlertTriangle },
    ],
  },
  {
    label: 'Tài chính',
    items: [
      { to: '/admin/revenue', label: 'Doanh thu', icon: BarChart3, adminOnly: true },
    ],
  },
  {
    label: 'Danh mục & Lịch',
    items: [
      { to: '/admin/movies', label: 'Phim', icon: Film, adminOnly: true },
      { to: '/admin/cinemas', label: 'Cụm rạp & Phòng', icon: Building2, adminOnly: true },
      { to: '/admin/showtimes', label: 'Lịch chiếu', icon: CalendarDays },
      { to: '/admin/catalog', label: 'Combo & Voucher', icon: Sliders, adminOnly: true },
    ],
  },
  {
    label: 'Người dùng & Nội dung',
    items: [
      { to: '/admin/users', label: 'Thành viên & Nhân sự', icon: Users, adminOnly: true },
      { to: '/admin/cms', label: 'Nội dung CMS', icon: Newspaper, adminOnly: true },
    ],
  },
  {
    label: 'Giám sát',
    items: [
      { to: '/admin/webhooks', label: 'Nhật ký Webhook', icon: Webhook, adminOnly: true },
      { to: '/admin/audit', label: 'Nhật ký Audit', icon: FileSearch, adminOnly: true },
    ],
  },
];

interface AdminSidebarProps {
  isAdmin: boolean;
  isDark: boolean;
  role: string;
  userName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({ isAdmin, isDark, role, userName, mobileOpen, onCloseMobile }: AdminSidebarProps) {
  const shellBg = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-neutral-200 text-[#333333]';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const navInactive = isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-[#4A4A4A] hover:bg-neutral-100';

  const content = (
    <div className={`flex h-full flex-col justify-between border-r ${shellBg}`}>
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-extrabold tracking-wide text-[#F58020]">CINEMAVERSE</p>
            <p className={`text-[11px] font-semibold ${muted}`}>Cổng Quản Trị ({role})</p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu quản trị"
            className="rounded p-1.5 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Điều hướng quản trị" className="space-y-5">
          {NAV_GROUPS.map((group) => {
            const visible = group.items.filter((item) => !item.adminOnly || isAdmin);
            if (visible.length === 0) return null;
            return (
              <div key={group.label} className="space-y-1">
                <p className={`px-2.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>{group.label}</p>
                {visible.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-bold transition-colors ${
                        isActive ? 'bg-[#F58020] text-white' : navInactive
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </div>

      <div className={`space-y-2 border-t p-4 ${isDark ? 'border-slate-800' : 'border-neutral-200'}`}>
        <p className="truncate text-xs font-bold">{userName}</p>
        <Link
          to={ROUTES.home}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-bold transition-colors ${
            isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-neutral-300 text-[#034EA2] hover:bg-blue-50'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Về trang khách
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside className="relative z-10 h-[100dvh] w-64 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
}
