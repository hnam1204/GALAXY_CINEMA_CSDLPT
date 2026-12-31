import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, GraduationCap, MapPin, Ticket } from 'lucide-react';
import { U22_OFFERS, U22_RULES } from '@/features/editorial-home';
import { useCinemaGroups } from '@/features/showtime';
import { ROUTES } from '@/shared/config/constants';
import { sortCinemasByDistance } from '@/shared/lib/geo';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function U22Page() {
  const navigate = useNavigate();
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const coords = useLocationStore((s) => s.coords);
  const initEdgeLocation = useLocationStore((s) => s.initEdgeLocation);

  useEffect(() => {
    void initEdgeLocation();
  }, [initEdgeLocation]);

  const nearestCinema = useMemo(() => {
    const all = cinemaGroups.flatMap((g) => g.cinemas);
    if (!coords || all.length === 0) return null;
    return sortCinemasByDistance(all, coords)[0] ?? null;
  }, [cinemaGroups, coords]);

  const handleOpenNearest = () => {
    if (nearestCinema) {
      navigate(`${ROUTES.cinemas}/${nearestCinema.slug}`);
      return;
    }
    navigate(`${ROUTES.cinemas}?nearest=1`);
  };

  useDocumentMeta(
    'Ưu Đãi Thành Viên U22 / CineG | CINEMAVERSE',
    'Thể lệ và bảng giá vé ưu đãi U22 / CineG từ 45.000đ dành cho học sinh, sinh viên từ 22 tuổi trở xuống tại CINEMAVERSE.',
  );

  return (
    <div className="pb-14">
      <section className="bg-gradient-to-r from-[#034EA2] via-[#0a5ec0] to-[#F58020] py-12 text-white">
        <div className="mx-auto flex max-w-screen-xl flex-col items-start justify-between gap-6 px-4 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="h-4 w-4" /> Chương Trình U22 / CineG
            </span>
            <h1 className="text-3xl font-extrabold leading-tight md:text-4xl">
              Đặc Quyền Điện Ảnh Cho Thế Hệ Trẻ Dưới 22 Tuổi
            </h1>
            <p className="text-sm text-white/90 md:text-base">
              Vé xem phim 2D chỉ từ 45.000đ cùng Combo bắp nước U22 siêu tiết kiệm dành riêng cho
              học sinh, sinh viên và thành viên từ 22 tuổi trở xuống.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenNearest}
            className="inline-flex items-center gap-2 rounded bg-white px-6 py-3 text-sm font-extrabold text-[#034EA2] shadow-lg transition hover:bg-orange-50 hover:text-[#F58020]"
          >
            <MapPin className="h-4 w-4" /> Xem Rạp Gần Nhất
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-screen-xl space-y-10 px-4 pt-10">
        <section className="space-y-5">
          <SectionHeading title="BẢNG GIÁ ƯU ĐÃI U22 / CINEG" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {U22_OFFERS.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-6 shadow-xs transition hover:border-[#F58020]"
              >
                <div className="space-y-3">
                  <span className="inline-block rounded bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#F58020]">
                    {offer.badge}
                  </span>
                  <h3 className="text-lg font-bold text-[#333333]">{offer.title}</h3>
                  <p className="text-2xl font-extrabold text-[#034EA2]">{offer.price}</p>
                  <p className="text-sm text-[#4A4A4A]">{offer.detail}</p>
                </div>
                <div className="mt-5 border-t border-neutral-100 pt-4">
                  <Link
                    to={ROUTES.cinemas}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F26B38] hover:underline"
                  >
                    <Ticket className="h-4 w-4" /> Xem lịch chiếu tại rạp
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-neutral-200 bg-[#F9F9F9] p-6">
          <SectionHeading title="THỂ LỆ & QUY ĐỊNH ÁP DỤNG" />
          <ul className="space-y-3 pt-1">
            {U22_RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-2.5 text-sm text-[#4A4A4A]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#034EA2]" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
