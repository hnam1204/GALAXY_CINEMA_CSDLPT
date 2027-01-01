import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import type { CinemaGroup } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';

type GroupId = 'phim' | 'corner' | 'event' | 'cinemas';

interface MobileDrawerNavProps {
  cinemaGroups: CinemaGroup[];
  user: { name: string; stars: number; role: string } | null | undefined;
  onNavigate: () => void;
}

function AccordionSection({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-neutral-100 py-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={`flex w-full items-center justify-between rounded px-3 py-2 text-left font-semibold transition-colors ${
          open ? 'text-[#F58020]' : 'text-[#333333] hover:bg-orange-50'
        }`}
      >
        <span>{label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180 text-[#F58020]' : ''}`} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="space-y-1 pb-2 pl-5 pt-1 text-xs">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function MobileDrawerNav({ cinemaGroups, user, onNavigate }: MobileDrawerNavProps) {
  const [openGroup, setOpenGroup] = useState<GroupId | null>(null);
  const toggle = (id: GroupId) => setOpenGroup((current) => (current === id ? null : id));
  const subLinkClass = 'block rounded px-2 py-1.5 font-medium text-[#4A4A4A] hover:bg-orange-50 hover:text-[#F58020]';

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-2 text-sm">
      <AccordionSection label="Phim" open={openGroup === 'phim'} onToggle={() => toggle('phim')}>
        <Link to={ROUTES.showing} onClick={onNavigate} className={subLinkClass}>Phim Đang Chiếu</Link>
        <Link to={ROUTES.comingSoon} onClick={onNavigate} className={subLinkClass}>Phim Sắp Chiếu</Link>
        <Link to={`${ROUTES.showing}?tab=imax`} onClick={onNavigate} className={subLinkClass}>Phim IMAX</Link>
      </AccordionSection>

      <AccordionSection label="Góc Điện Ảnh" open={openGroup === 'corner'} onToggle={() => toggle('corner')}>
        <Link to={ROUTES.showing} onClick={onNavigate} className={subLinkClass}>Thể Loại Phim</Link>
        <Link to={`${ROUTES.reviews}?tab=reviews`} onClick={onNavigate} className={subLinkClass}>Bình Luận Phim</Link>
        <Link to={`${ROUTES.reviews}?tab=blog`} onClick={onNavigate} className={subLinkClass}>Blog Điện Ảnh</Link>
      </AccordionSection>

      <AccordionSection label="Sự Kiện" open={openGroup === 'event'} onToggle={() => toggle('event')}>
        <Link to={ROUTES.promotions} onClick={onNavigate} className={subLinkClass}>Ưu đãi</Link>
        <Link to={`${ROUTES.showing}?tab=imax`} onClick={onNavigate} className={subLinkClass}>Phim Hay Tháng</Link>
      </AccordionSection>

      <AccordionSection label="Rạp / Giá Vé" open={openGroup === 'cinemas'} onToggle={() => toggle('cinemas')}>
        <div className="space-y-2.5">
          {cinemaGroups.map((group) => (
            <div key={group.region}>
              <p className="px-2 text-[11px] font-bold uppercase text-[#034EA2]">{group.region}</p>
              <div className="mt-0.5 space-y-0.5 pl-2">
                {group.cinemas.map((cinema) => (
                  <Link key={cinema.id} to={`${ROUTES.cinemas}/${cinema.slug}`} onClick={onNavigate} className={subLinkClass}>
                    {cinema.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </AccordionSection>

      <Link to={ROUTES.premiumHall} onClick={onNavigate} className="block border-b border-neutral-100 px-3 py-2.5 font-semibold text-[#333333] hover:text-[#F58020]">
        Rạp Đặc Biệt
      </Link>
      <Link to={ROUTES.u22} onClick={onNavigate} className="block border-b border-neutral-100 px-3 py-2.5 font-semibold text-[#333333] hover:text-[#F58020]">
        Ưu Đãi U22 / CiNEG
      </Link>
      <Link to={ROUTES.faq} onClick={onNavigate} className="block border-b border-neutral-100 px-3 py-2.5 font-semibold text-[#333333] hover:text-[#F58020]">
        Hỏi Đáp &amp; Chính Sách
      </Link>

      {user && (user.role === 'ADMIN' || user.role === 'STAFF' ? (
        <Link to={user.role === 'ADMIN' ? '/admin/dashboard' : '/admin/checkin'} onClick={onNavigate} className="mt-2 block rounded bg-blue-50 px-3 py-2.5 font-semibold text-[#034EA2]">
          Vào Cổng Quản Trị ({user.role})
        </Link>
      ) : (
        <Link to={ROUTES.member} onClick={onNavigate} className="mt-2 block rounded bg-blue-50 px-3 py-2.5 font-semibold text-[#034EA2]">
          Tài khoản {user.name} ({user.stars} ★)
        </Link>
      ))}
    </nav>
  );
}
