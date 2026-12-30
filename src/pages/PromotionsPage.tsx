import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { usePromotions } from '@/features/editorial-home';
import { QuickBookingSidebarWidget } from '@/features/editorial-home';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function PromotionsPage() {
  useDocumentMeta(
    'Ưu Đãi & Khuyến Mãi | Galaxy Cinema',
    'Tổng hợp chương trình khuyến mãi, ưu đãi thành viên G-Star và U22 tại Galaxy Cinema.',
  );
  const { data: promotions = [], isLoading, isError, refetch } = usePromotions();
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <SectionHeading title="ƯU ĐÃI & KHUYẾN MÃI" as="h1" className="mb-6" />
        {isLoading ? (
          <QueryLoadingState />
        ) : isError ? (
          <QueryErrorState onRetry={() => void refetch()} />
        ) : promotions.length === 0 ? (
          <QueryEmptyState message="Chưa có khuyến mãi." />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
            {promotions.map((promo) => (
              <Link
                key={promo.id}
                to={`${ROUTES.promotions}/${promo.slug}`}
                className="group block overflow-hidden rounded-lg border border-neutral-100 shadow-xs"
              >
                <div className="aspect-[16/10] overflow-hidden bg-neutral-100">
                  <SafeImage
                    kind="banner"
                    src={promo.imageLandscape}
                    alt={promo.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <h3 className="line-clamp-2 text-sm font-bold text-[#333333] group-hover:text-[#034ea2]">
                    {promo.name}
                  </h3>
                </div>
              </Link>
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
