import { Link } from 'react-router-dom';
import { Clapperboard, MapPin, Sparkles } from 'lucide-react';
import { PREMIUM_HALLS } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { SafeImage } from '@/shared/ui/SafeImage';

const FORMAT_SPECS = [
  { code: 'IMAX', desc: 'Màn hình cong cực đại, khung hình mở rộng tối đa tầm nhìn.' },
  { code: 'Dolby Atmos', desc: 'Âm thanh vòm đa chiều 360°, tái hiện sống động từng chi tiết.' },
  { code: '4DX', desc: 'Ghế chuyển động đa trục kết hợp hiệu ứng gió, nước, mùi hương.' },
  { code: 'IMAX Laser', desc: 'Hệ thống chiếu Laser 4K sắc nét, độ tương phản và dải màu vượt trội.' },
];

export default function PremiumHallPage() {
  useDocumentMeta(
    'Rạp Đặc Biệt — IMAX, Dolby Atmos, 4DX & IMAX Laser | CINEMAVERSE',
    'Khám phá hệ thống phòng chiếu đặc biệt IMAX, Dolby Atmos, 4DX và IMAX Laser tại CINEMAVERSE.',
  );

  return (
    <div className="bg-[#F9F9F9] pb-14 pt-10">
      <div className="mx-auto max-w-screen-xl space-y-8 px-4">
        <div className="space-y-3 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F58020]">
            <Sparkles className="h-3.5 w-3.5" /> Trải Nghiệm Điện Ảnh Đỉnh Cao
          </span>
          <h1 className="text-2xl font-extrabold uppercase tracking-wide text-[#333333] md:text-[32px]">
            RẠP ĐẶC BIỆT
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[#777777]">
            Hệ thống phòng chiếu cao cấp trang bị công nghệ IMAX, Dolby Atmos, 4DX và IMAX Laser
            tại các cụm rạp hàng đầu của CINEMAVERSE.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FORMAT_SPECS.map((fmt) => (
            <div key={fmt.code} className="rounded-lg border border-neutral-200 bg-white p-4 shadow-xs">
              <p className="text-sm font-extrabold text-[#034EA2]">{fmt.code}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#4A4A4A]">{fmt.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PREMIUM_HALLS.map((hall) => (
            <Link
              key={hall.id}
              to={`${ROUTES.cinemas}/${hall.cinemaSlug}`}
              className="group flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-[#F58020] hover:shadow-md"
            >
              <div className={`relative isolate flex aspect-[16/9] w-full flex-col justify-between overflow-hidden bg-gradient-to-br ${hall.themeClass} p-4 text-white`}>
                <SafeImage
                  kind="banner"
                  src={`/halls/${hall.id}.webp`}
                  alt={`Minh họa phòng chiếu ${hall.badges[0]} tại ${hall.name}`}
                  width={960}
                  height={540}
                  loading="lazy"
                  className="absolute inset-0 -z-10 h-full w-full object-cover"
                />
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded bg-black/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    <Clapperboard className="h-3.5 w-3.5 text-[#F58020]" /> CINEMAVERSE PREMIUM
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {hall.badges.map((badge) => (
                    <span
                      key={badge}
                      className="rounded bg-[#F58020] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-[#333333] transition-colors group-hover:text-[#034EA2]">
                    {hall.name}
                  </h2>
                  <p className="flex items-start gap-1.5 text-xs text-[#777777]">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F58020]" />
                    <span>{hall.address}</span>
                  </p>
                  <p className="text-xs leading-relaxed text-[#4A4A4A]">{hall.highlight}</p>
                </div>
                <span className="inline-block text-xs font-bold text-[#034EA2] group-hover:text-[#F58020]">
                  Xem lịch chiếu &amp; giá vé →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
