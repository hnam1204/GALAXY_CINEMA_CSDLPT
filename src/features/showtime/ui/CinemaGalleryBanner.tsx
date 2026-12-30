import { SafeImage } from '@/shared/ui/SafeImage';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface GallerySlide {
  id: string;
  image: string;
  title: string;
}

interface CinemaGalleryBannerProps {
  cinemaName: string;
  slides: GallerySlide[];
}

export function CinemaGalleryBanner({ cinemaName, slides }: CinemaGalleryBannerProps) {
  const [index, setIndex] = useState(0);
  const safeSlides = slides.filter((s) => Boolean(s.image));
  const gallerySlides = safeSlides.length > 0
    ? safeSlides
    : [{ id: 'fallback', image: '/fallback-banner.svg', title: 'Cinema' }];

  const current = gallerySlides[index % gallerySlides.length];
  const prev = () => setIndex((i) => (i - 1 + gallerySlides.length) % gallerySlides.length);
  const next = () => setIndex((i) => (i + 1) % gallerySlides.length);

  return (
    <div className="relative h-56 w-full overflow-hidden bg-neutral-900 sm:h-72">
      <SafeImage
        kind="banner"
        src={current.image}
        alt={`${cinemaName} - ${current.title}`}
        fetchPriority={index === 0 ? 'high' : 'auto'}
        decoding="async"
        className="h-full w-full object-cover opacity-85 transition-opacity duration-300"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      {gallerySlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Ảnh rạp trước"
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/80"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Ảnh rạp sau"
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/80"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
        {gallerySlides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setIndex(idx)}
            aria-label={`Xem ảnh ${idx + 1}`}
            className={`h-2 rounded-full transition-[width] ${
              idx === index % gallerySlides.length ? 'w-6 bg-[#F58020]' : 'w-2 bg-white/60'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
