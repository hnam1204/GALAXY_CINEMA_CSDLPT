import { Link } from 'react-router-dom';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';
import { useCinemaGroups } from '@/features/showtime';

const FOOTER_COLUMNS = [
  {
    heading: 'GIỚI THIỆU',
    links: [
      { label: 'Về Chúng Tôi', to: ROUTES.home },
      { label: 'Thoả Thuận Sử Dụng', to: ROUTES.home },
      { label: 'Quy Chế Hoạt Động', to: ROUTES.home },
      { label: 'Chính Sách Bảo Mật', to: ROUTES.home },
    ],
  },
  {
    heading: 'GÓC ĐIỆN ẢNH',
    links: [
      { label: 'Thể Loại Phim', to: ROUTES.showing },
      { label: 'Bình Luận Phim', to: ROUTES.reviews },
      { label: 'Blog Điện Ảnh', to: ROUTES.reviews },
      { label: 'Phim Hay Tháng', to: ROUTES.showing },
      { label: 'Phim IMAX', to: `${ROUTES.showing}?tab=imax` },
    ],
  },
  {
    heading: 'HỖ TRỢ',
    links: [
      { label: 'Góp Ý', to: ROUTES.home },
      { label: 'Sale & Services', to: ROUTES.promotions },
      { label: 'Rạp / Giá Vé', to: ROUTES.cinemas },
      { label: 'Tuyển Dụng', to: ROUTES.home },
      { label: 'FAQ', to: ROUTES.home },
    ],
  },
];

export function Footer() {
  const { data: cinemas = [] } = useCinemaGroups();
  return (
    <footer className="bg-[#333333] text-[#d0d0d0] text-xs">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 pb-8 border-b border-neutral-600">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wide text-white">
                {col.heading}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to} className="hover:text-[#f58020] transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-1 space-y-4">
            <img
              src={GALAXY_ASSETS.logo}
              alt="Galaxy Cinema"
              className="h-10 w-auto brightness-0 invert"
            />
            <div className="flex items-center gap-3 text-white font-semibold">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#f58020]"
              >
                Facebook
              </a>
              <span>•</span>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#f58020]"
              >
                YouTube
              </a>
              <span>•</span>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#f58020]"
              >
                Instagram
              </a>
            </div>
            <img
              src={GALAXY_ASSETS.boCongThuong}
              alt="Đã thông báo Bộ Công Thương"
              loading="lazy"
              className="h-11 w-auto"
            />
          </div>
        </div>

        <div className="py-8 border-b border-neutral-600">
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wide text-white">
            HỆ THỐNG RẠP
          </h4>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {cinemas.map((group) => (
              <div key={group.region}>
                <p className="mb-2 font-bold text-white uppercase text-[11px]">{group.region}</p>
                <ul className="space-y-1.5">
                  {group.cinemas.map((c) => (
                    <li key={c.id}>
                      <Link to={ROUTES.cinemas} className="hover:text-[#f58020] transition-colors">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 text-[11px] text-neutral-400">
          <img
            src={GALAXY_ASSETS.logo}
            alt="Galaxy Studio"
            className="h-8 w-auto brightness-0 invert shrink-0"
          />
          <div className="space-y-1">
            <p className="font-semibold text-neutral-200">CÔNG TY CỔ PHẦN PHIM THIÊN NGÂN</p>
            <p>3/9 Võ Văn Tần, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam</p>
            <p>
              ĐT: 028.39.333.303 - Hotline: 19002224 (9:00 - 22:00) - Email: hotro@galaxystudio.vn
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
