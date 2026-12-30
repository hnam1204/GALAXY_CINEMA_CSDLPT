import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { GALAXY_ASSETS, ROUTES } from '@/shared/config/constants';
import { FooterCinemaDirectory } from './FooterCinemaDirectory';

const FOOTER_COLUMNS = [
  {
    heading: 'GIỚI THIỆU',
    links: [
      { label: 'Về Chúng Tôi', to: `${ROUTES.faq}#gioi-thieu` },
      { label: 'Thỏa Thuận Sử Dụng', to: `${ROUTES.faq}#thoa-thuan` },
      { label: 'Quy Chế Hoạt Động', to: `${ROUTES.faq}#quy-che` },
      { label: 'Chính Sách Bảo Mật', to: `${ROUTES.faq}#bao-mat` },
    ],
  },
  {
    heading: 'GÓC ĐIỆN ẢNH',
    links: [
      { label: 'Phim Đang Chiếu', to: ROUTES.showing },
      { label: 'Phim Sắp Chiếu', to: ROUTES.comingSoon },
      { label: 'Phim IMAX', to: `${ROUTES.showing}?tab=imax` },
      { label: 'Bình Luận Phim', to: ROUTES.reviews },
      { label: 'Tin Khuyến Mãi', to: ROUTES.promotions },
    ],
  },
  {
    heading: 'HỖ TRỢ',
    links: [
      { label: 'Rạp / Giá Vé', to: ROUTES.cinemas },
      { label: 'Ưu Đãi U22 / CineG', to: ROUTES.u22 },
      { label: 'Câu Hỏi Thường Gặp', to: ROUTES.faq },
      { label: 'Tài Khoản G-Star', to: ROUTES.member },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#333333] text-xs text-[#D0D0D0]">
      <div className="mx-auto max-w-screen-xl px-4 py-10">
        <div className="grid grid-cols-2 gap-8 border-b border-neutral-600 pb-8 md:grid-cols-4">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wide text-white">
                {col.heading}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to} className="transition-colors hover:text-[#F58020]">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-span-2 space-y-4 md:col-span-1">
            <div className="inline-block rounded-lg bg-white/95 px-3 py-1.5 shadow-xs">
              <SafeImage
                src={GALAXY_ASSETS.logo}
                alt="CINEMAVERSE"
                className="h-9 w-auto object-contain"
              />
            </div>
            <div className="flex items-center gap-3 font-semibold text-white">
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-[#F58020]">
                Facebook
              </a>
              <span>•</span>
              <a href="https://youtube.com" target="_blank" rel="noreferrer" className="hover:text-[#F58020]">
                YouTube
              </a>
              <span>•</span>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-[#F58020]">
                Instagram
              </a>
            </div>
            <svg
              viewBox="0 0 180 48"
              className="h-11 w-auto"
              role="img"
              aria-label="Đã thông báo Bộ Công Thương"
            >
              <rect x="1" y="1" width="178" height="46" rx="6" fill="#034EA2" stroke="#ffffff" strokeOpacity="0.25" />
              <circle cx="24" cy="24" r="12" fill="#F58020" />
              <path d="M18.5 24.5l3.5 3.5 7.5-8" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <text x="44" y="20" fill="#ffffff" fontSize="9.5" fontWeight="700" fontFamily="Nunito Sans, sans-serif">
                ĐÃ THÔNG BÁO
              </text>
              <text x="44" y="34" fill="#F58020" fontSize="10.5" fontWeight="800" fontFamily="Nunito Sans, sans-serif">
                BỘ CÔNG THƯƠNG
              </text>
            </svg>
          </div>
        </div>

        <FooterCinemaDirectory />

        <div className="flex flex-col items-start gap-4 pt-6 text-[11px] text-neutral-400 sm:flex-row sm:items-center">
          <div className="inline-block shrink-0 rounded-md bg-white/95 px-2.5 py-1">
            <SafeImage
              src={GALAXY_ASSETS.logo}
              alt="CINEMAVERSE"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-neutral-200">CINEMAVERSE — VŨ TRỤ ĐIỆN ẢNH</p>
            <p>3/9 Võ Văn Tần, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam</p>
            <p>
              Hotline: 1900 2224 (9:00 - 22:00) · Email: hotro@cinemaverse.vn · © {new Date().getFullYear()} CINEMAVERSE
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
