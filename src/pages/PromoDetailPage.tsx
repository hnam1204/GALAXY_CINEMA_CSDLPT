import { SafeImage } from '@/shared/ui/SafeImage';
import { Link, useParams } from 'react-router-dom';
import { QuickBookingSidebarWidget, usePromotionBySlug } from '@/features/editorial-home';
import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { ROUTES } from '@/shared/config/constants';

export default function PromoDetailPage() {
  const { slug = '' } = useParams();
  const { data: promo, isLoading, isError, refetch } = usePromotionBySlug(slug);
  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState onRetry={() => void refetch()} />;
  if (!promo) return <QueryEmptyState message="Không tìm thấy khuyến mãi." />;
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <article className="space-y-5 lg:col-span-8">
        <nav className="text-xs text-neutral-500">
          <Link to={ROUTES.home} className="hover:text-[#034ea2]">
            Trang chủ
          </Link>{' '}
          /{' '}
          <Link to={ROUTES.promotions} className="hover:text-[#034ea2]">
            Ưu đãi
          </Link>{' '}
          / <span className="text-[#333333]">{promo.name}</span>
        </nav>
        <h1 className="text-2xl font-extrabold text-[#333333]">{promo.name}</h1>
        <SafeImage
          kind="banner"
          src={promo.imageLandscape}
          alt={promo.name}
          loading="eager"
          decoding="async"
          className="aspect-[16/10] w-full rounded-lg object-cover"
        />
        <div className="space-y-3 text-sm leading-relaxed text-[#4a4a4a]">
          <p>
            Chương trình <strong>{promo.name}</strong> dành cho khách hàng thành viên CINEMAVERSE
            khi đặt vé trực tuyến hoặc mua vé tại quầy trên toàn hệ thống.
          </p>
          <p>
            <strong>Điều kiện áp dụng:</strong> Áp dụng cho các suất chiếu 2D, Dolby Atmos và IMAX
            trong thời gian diễn ra ưu đãi (không cộng dồn nhiều mã giảm giá trong cùng 01 giao dịch).
          </p>
        </div>
      </article>
      <div className="lg:col-span-4">
        <QuickBookingSidebarWidget />
      </div>
    </div>
  );
}
