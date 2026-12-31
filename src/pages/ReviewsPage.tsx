import { SafeImage } from '@/shared/ui/SafeImage';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, ThumbsUp } from 'lucide-react';
import { QuickBookingSidebarWidget, useArticles } from '@/features/editorial-home';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function ReviewsPage() {
  useDocumentMeta(
    'Bình Luận Phim & Góc Điện Ảnh | CINEMAVERSE',
    'Review phim chiếu rạp, phân tích điện ảnh và tin tức mới nhất tại CINEMAVERSE.',
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const normalizeTab = (raw: string | null): 'all' | 'reviews' | 'blog' => {
    if (raw === 'reviews') return 'reviews';
    if (raw === 'blog' || raw === 'blogs') return 'blog';
    return 'all';
  };
  const [category, setCategory] = useState<'all' | 'reviews' | 'blog'>(() => normalizeTab(tabParam));

  useEffect(() => {
    setCategory(normalizeTab(tabParam));
  }, [tabParam]);
  const apiCategory = category === 'blog' ? 'blogs' : category === 'reviews' ? 'reviews' : undefined;
  const { data: items = [], isLoading, isError, refetch } = useArticles(apiCategory);
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <SectionHeading
            title={category === 'blog' ? 'BLOG ĐIỆN ẢNH' : category === 'reviews' ? 'BÌNH LUẬN PHIM' : 'GÓC ĐIỆN ẢNH'}
            as="h1"
          />
          <select
            value={category}
            onChange={(e) => {
              const next = e.target.value as 'all' | 'reviews' | 'blog';
              setCategory(next);
              if (next === 'all') setSearchParams({});
              else setSearchParams({ tab: next });
            }}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium outline-none"
          >
            <option value="all">Tất Cả</option>
            <option value="reviews">Bình Luận Phim</option>
            <option value="blog">Blog Điện Ảnh</option>
          </select>
        </div>
        {isLoading ? (
          <QueryLoadingState />
        ) : isError ? (
          <QueryErrorState onRetry={() => void refetch()} />
        ) : items.length === 0 ? (
          <QueryEmptyState message="Chưa có bài viết." />
        ) : (
          <div className="space-y-5">
            {items.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col gap-4 border-b border-neutral-100 pb-5 sm:flex-row"
              >
                <Link
                  to={`${ROUTES.reviews}/${item.slug}`}
                  className="aspect-[16/10] shrink-0 overflow-hidden rounded-md bg-neutral-100 sm:w-56"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
                <div className="flex-1 space-y-2">
                  <h2 className="text-base font-bold text-[#333333] group-hover:text-[#034ea2]">
                    <Link to={`${ROUTES.reviews}/${item.slug}`}>{item.title}</Link>
                  </h2>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded bg-[#1877f2] px-2 py-0.5 font-semibold text-white">
                      <ThumbsUp className="h-3 w-3" /> Thích {item.likes}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-neutral-200 px-2 py-0.5 text-neutral-700">
                      <Eye className="h-3 w-3" /> {item.views.toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-neutral-500">
                    Phân tích chi tiết nội dung, diễn xuất, kỹ xảo và trải nghiệm âm thanh hình ảnh
                    tại rạp CINEMAVERSE...
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <div className="lg:col-span-4">
        <QuickBookingSidebarWidget />
      </div>
    </div>
  );
}
