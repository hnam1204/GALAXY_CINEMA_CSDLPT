import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { MapPin, Sparkles } from 'lucide-react';
import { useBanners } from '@/features/hero-banner';
import { PREMIUM_HALLS } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function PremiumHallPage() {
  useDocumentMeta(
    'Rạp Đặc Biệt — IMAX, Dolby Atmos & Phòng Chiếu Cao Cấp | CINEMAVERSE',
    'Khám phá hệ thống phòng chiếu đặc biệt IMAX Laser, Dolby Vision + Atmos, VIP Lagom và CineX tại CINEMAVERSE.',
  );
  const { data: banners = [] } = useBanners();
  const fallbackImages = banners
    .map((b) => b.imageLandscape || b.image)
    .filter(Boolean);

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
            Hệ thống phòng chiếu cao cấp trang bị công nghệ IMAX Laser, Dolby Vision + Atmos và ghế
            VIP Lagom tại các cụm rạp hàng đầu của Galaxy Cinema.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PREMIUM_HALLS.map((hall, idx) => {
            const cover = fallbackImages[idx % Math.max(1, fallbackImages.length)];
            return (
              <Link
                key={hall.id}
                to={`${ROUTES.cinemas}/${hall.cinemaSlug}`}
                className="group flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-[#F58020] hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-900">
                  {cover && (
                    <SafeImage
                      kind="banner"
                      src={cover}
                      alt={hall.name}
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 flex flex-wrap gap-1.5">
                    {hall.badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded bg-[#F58020] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white shadow-xs"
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
