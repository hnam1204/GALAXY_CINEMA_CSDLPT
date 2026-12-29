import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { useBanners } from '../model/useBanners';

export function HeroCarousel() {
  const { data: banners = [] } = useBanners();
  const slides = banners.slice(0, 8);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    if (slides.length === 0) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  const getHref = (link: string) => {
    if (link.includes('/dat-ve/')) {
      const slug = link.split('/dat-ve/')[1]?.replace(/\/$/, '');
      if (slug && slug !== 'null') return `${ROUTES.movieDetail}/${slug}`;
    }
    return ROUTES.showing;
  };

  return (
    <section
      className="relative w-full overflow-hidden bg-neutral-900"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (delta > 45) prev();
        else if (delta < -45) next();
        touchStartX.current = null;
      }}
    >
      <div className="relative mx-auto max-w-[1440px] aspect-[16/9] sm:aspect-[21/8] lg:aspect-[3/1] overflow-hidden">
        <div
          className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.25,0.8,0.25,1)] will-change-transform"
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {slides.map((slide, idx) => (
            <Link key={slide.id} to={getHref(slide.link)} className="h-full w-full shrink-0">
              <img
                src={slide.image || slide.imageLandscape}
                alt={slide.name}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                className="h-full w-full object-cover"
              />
            </Link>
          ))}
        </div>

        {slides.length > 0 && (
          <>
            <button
              onClick={prev}
              aria-label="Slide trước"
              className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white transition-all duration-300 hover:bg-black/75 hover:scale-105"
            >
              <ChevronLeft className="h-5 w-5 md:h-6 md:w-6" />
            </button>
            <button
              onClick={next}
              aria-label="Slide sau"
              className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white transition-all duration-300 hover:bg-black/75 hover:scale-105"
            >
              <ChevronRight className="h-5 w-5 md:h-6 md:w-6" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 md:bottom-9 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setIndex(idx)}
              aria-label={`Chọn banner ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === index ? 'w-6 bg-[#f58020]' : 'w-2 bg-white/60 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
