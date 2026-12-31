import { SafeImage } from '@/shared/ui/SafeImage';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Eye, ThumbsUp } from 'lucide-react';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { Button } from '@/shared/ui/Button';
import { ROUTES } from '@/shared/config/constants';
import { useArticles } from '../model/useEditorialData';

export function CinemaCornerSection() {
  const [tab, setTab] = useState<'reviews' | 'blogs'>('reviews');
  const { data: list = [], isLoading } = useArticles(tab);
  const featured = list[0];
  const compactList = list.slice(1, 4);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 border-t border-neutral-100">
      <div className="mb-7 flex flex-wrap items-center gap-6">
        <SectionHeading title="GÓC ĐIỆN ẢNH" />
        <div className="flex items-center gap-5 text-sm md:text-base font-semibold">
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`relative pb-1.5 transition-colors ${
              tab === 'reviews'
                ? 'text-[#034ea2] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#034ea2]'
                : 'text-[#4a4a4a] hover:text-[#034ea2]'
            }`}
          >
            Bình luận phim
          </button>
          <button
            type="button"
            onClick={() => setTab('blogs')}
            className={`relative pb-1.5 transition-colors ${
              tab === 'blogs'
                ? 'text-[#034ea2] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#034ea2]'
                : 'text-[#4a4a4a] hover:text-[#034ea2]'
            }`}
          >
            Blog điện ảnh
          </button>
        </div>
      </div>

      <div className="grid min-h-[380px] grid-cols-1 gap-6 lg:grid-cols-2">
        {isLoading ? (
          <>
            <div className="space-y-3">
              <div className="aspect-[16/9] w-full rounded-lg glx-skeleton" />
              <div className="h-6 w-4/5 rounded glx-skeleton" />
            </div>
            <div className="flex flex-col justify-between gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="aspect-[16/10] w-36 shrink-0 rounded-md glx-skeleton sm:w-44" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-5 w-full rounded glx-skeleton" />
                    <div className="h-4 w-2/3 rounded glx-skeleton" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {featured && (
              <article className="group">
                <Link
                  to={ROUTES.reviews}
                  className="block overflow-hidden rounded-lg aspect-[16/9] bg-neutral-100"
                >
                  <SafeImage
                    kind="banner"
                    src={featured.image}
                    alt={featured.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
                <h3 className="mt-3 text-base md:text-lg font-bold text-[#333333] group-hover:text-[#034ea2] line-clamp-2">
                  <Link to={ROUTES.reviews}>{featured.title}</Link>
                </h3>
                <div className="mt-2.5 flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-[#1877f2] px-2.5 py-1 font-semibold text-white">
                    <ThumbsUp className="h-3 w-3" /> Thích {featured.likes}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-neutral-200 px-2.5 py-1 text-neutral-700">
                    <Eye className="h-3 w-3" /> {featured.views.toLocaleString('vi-VN')}
                  </span>
                </div>
              </article>
            )}

            <div className="flex flex-col justify-between gap-4">
              {compactList.map((item) => (
                <article key={item.id} className="group flex gap-4">
                  <Link
                    to={ROUTES.reviews}
                    className="w-36 sm:w-44 shrink-0 overflow-hidden rounded-md aspect-[16/10] bg-neutral-100"
                  >
                    <SafeImage
                      kind="banner"
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-col justify-between py-0.5">
                    <h3 className="text-sm md:text-[15px] font-bold text-[#333333] group-hover:text-[#034ea2] line-clamp-2">
                      <Link to={ROUTES.reviews}>{item.title}</Link>
                    </h3>
                    <div className="mt-2 flex items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded bg-[#1877f2] px-2 py-0.5 font-semibold text-white">
                        <ThumbsUp className="h-3 w-3" /> Thích {item.likes}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-neutral-200 px-2 py-0.5 text-neutral-700">
                        <Eye className="h-3 w-3" /> {item.views.toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-8 flex justify-center">
        <Link to={ROUTES.reviews}>
          <Button variant="outline" className="px-7">
            Xem thêm <ChevronRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </section>
  );
}
