import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';
import { usePromotions } from '../model/useEditorialData';

export function PromoSection() {
  const { data: promos = [], isLoading } = usePromotions();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 border-t border-neutral-100">
      <SectionHeading title="TIN KHUYẾN MÃI" className="mb-7" />

      <div className="grid min-h-[240px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-[16/10] w-full rounded-lg glx-skeleton" />
                <div className="h-10 w-5/6 rounded glx-skeleton" />
              </div>
            ))
          : promos.slice(0, 4).map((promo) => (
              <Link
                key={promo.id}
                to={ROUTES.promotions}
                className="group block overflow-hidden rounded-lg"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-neutral-100">
                  <SafeImage
                    kind="banner"
                    src={promo.imageLandscape}
                    alt={promo.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-[#333333] group-hover:text-[#034ea2] line-clamp-2">
                  {promo.name}
                </h3>
              </Link>
            ))}
      </div>
    </section>
  );
}
