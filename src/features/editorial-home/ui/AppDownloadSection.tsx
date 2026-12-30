import { SafeImage } from '@/shared/ui/SafeImage';
import { useEffect, useState } from 'react';
import { GALAXY_ASSETS } from '@/shared/config/constants';
import { useMoviesByTab } from '@/features/movie-catalog';

export function AppDownloadSection() {
  const { data: movies = [] } = useMoviesByTab('showing');
  const previewPosters = movies.slice(0, 4);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (previewPosters.length === 0) return undefined;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % previewPosters.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [previewPosters.length]);

  return (
    <section
      className="relative overflow-hidden bg-[#034ea2] py-12 text-white"
      style={{
        backgroundImage: `url(${GALAXY_ASSETS.appPatternBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 md:grid-cols-2">
        <div className="flex justify-center">
          <div className="relative h-72 w-40 overflow-hidden rounded-[28px] border-4 border-white/85 bg-black shadow-2xl">
            <div className="absolute left-1/2 top-2 z-10 h-3 w-14 -translate-x-1/2 rounded-full bg-black/90" />
            <div
              className="flex h-full transition-transform duration-500 ease-in-out"
              style={{ transform: `translate3d(-${slideIdx * 100}%, 0, 0)` }}
            >
              {previewPosters.map((m) => (
                <div key={m.id} className="relative h-full w-full shrink-0">
                  <SafeImage
                    src={m.imagePortrait}
                    alt={m.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2.5 text-center">
                    <span className="inline-block rounded bg-[#f58020] px-2.5 py-1 text-[10px] font-bold">
                      Đặt Vé 1 Chạm
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 text-center md:text-left">
          <h2 className="text-2xl md:text-3xl font-extrabold leading-tight">
            Đặt Vé Online - Không Lo Trễ Nải
          </h2>
          <p className="text-sm md:text-base text-blue-100 max-w-md mx-auto md:mx-0">
            Ghét đông đúc ồn ào? Lười xếp hàng mua vé? Hãy tải ngay ứng dụng Galaxy Cinema để chọn
            ghế đẹp và bắp nước chỉ trong vài giây.
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
            <div className="rounded bg-white p-1.5 shadow">
              <SafeImage
                src={GALAXY_ASSETS.qrCode}
                alt="QR Tải App Galaxy Cinema"
                loading="lazy"
                className="h-20 w-20"
              />
            </div>
            <span className="text-xs font-bold uppercase text-blue-200">OR</span>
            <div className="flex flex-col gap-2">
              <a
                href="https://apps.apple.com"
                target="_blank"
                rel="noreferrer"
                className="rounded border border-white/40 bg-black/80 px-4 py-2 text-xs font-bold transition hover:bg-black"
              >
                Tải trên App Store
              </a>
              <a
                href="https://play.google.com"
                target="_blank"
                rel="noreferrer"
                className="rounded border border-white/40 bg-black/80 px-4 py-2 text-xs font-bold transition hover:bg-black"
              >
                Tải trên Google Play
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
