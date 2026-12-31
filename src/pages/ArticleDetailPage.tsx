import { SafeImage } from '@/shared/ui/SafeImage';
import { Link, useParams } from 'react-router-dom';
import { Eye, ThumbsUp } from 'lucide-react';
import {
  QuickBookingSidebarWidget,
  useArticleBySlug,
  useArticles,
} from '@/features/editorial-home';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { ROUTES } from '@/shared/config/constants';

export default function ArticleDetailPage() {
  const { slug = '' } = useParams();
  const { data: article, isLoading, isError, refetch } = useArticleBySlug(slug);
  const { data: all = [] } = useArticles();
  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState onRetry={() => void refetch()} />;
  if (!article) return <QueryEmptyState message="Không tìm thấy bài viết." />;
  const related = all.filter((item) => item.id !== article.id).slice(0, 4);
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <article className="space-y-5 lg:col-span-8">
        <nav className="text-xs text-neutral-500">
          <Link to={ROUTES.home} className="hover:text-[#034ea2]">
            Trang chủ
          </Link>{' '}
          /{' '}
          <Link to={ROUTES.reviews} className="hover:text-[#034ea2]">
            Bình luận phim
          </Link>{' '}
          / <span className="text-[#333333]">{article.title}</span>
        </nav>
        <h1 className="text-2xl font-extrabold leading-snug text-[#333333]">{article.title}</h1>
        <div className="flex items-center gap-3 border-b border-neutral-200 pb-4 text-xs">
          <span className="inline-flex items-center gap-1 rounded bg-[#1877f2] px-2.5 py-1 font-semibold text-white">
            <ThumbsUp className="h-3 w-3" /> Thích {article.likes}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-neutral-200 px-2.5 py-1 text-neutral-700">
            <Eye className="h-3 w-3" /> {article.views.toLocaleString('vi-VN')}
          </span>
          <span className="text-neutral-500">29/12/2026</span>
        </div>
        <SafeImage
          kind="banner"
          src={article.image}
          alt={article.title}
          loading="eager"
          decoding="async"
          className="aspect-[16/9] w-full rounded-lg object-cover"
        />
        <div className="space-y-4 text-sm leading-relaxed text-[#4a4a4a]">
          <p>
            Chuyên mục <strong>{article.category === 'blogs' ? 'Blog Điện Ảnh' : 'Bình Luận Phim'}</strong>{' '}
            tại CINEMAVERSE tổng hợp góc nhìn chuyên sâu về <strong>{article.title}</strong>, từ nhịp
            dựng phim, diễn xuất cho tới trải nghiệm hình ảnh và âm thanh phòng chiếu.
          </p>
          <p>
            Đặt vé sớm trực tuyến trên CINEMAVERSE để chọn vị trí ghế đẹp và tích điểm thưởng Stars.
          </p>
        </div>
        <div className="border-t border-neutral-200 pt-6">
          <SectionHeading title="BÌNH LUẬN PHIM KHÁC" className="mb-4" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`${ROUTES.reviews}/${item.slug}`}
                className="group flex gap-3"
              >
                <SafeImage
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-24 shrink-0 rounded object-cover"
                />
                <p className="line-clamp-2 text-xs font-bold text-[#333333] group-hover:text-[#034ea2]">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </article>
      <div className="lg:col-span-4">
        <QuickBookingSidebarWidget />
      </div>
    </div>
  );
}
