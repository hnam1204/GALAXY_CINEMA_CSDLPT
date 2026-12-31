import { HeroCarousel } from '@/features/hero-banner';
import { QuickBookingBar } from '@/features/quick-booking';
import { MovieCatalogSection } from '@/features/movie-catalog';
import {
  AppDownloadSection,
  CinemaCornerSection,
  PromoSection,
  SeoAboutSection,
} from '@/features/editorial-home';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function HomePage() {
  useDocumentMeta(
    'CINEMAVERSE — Hệ Thống Rạp Chiếu Phim Hiện Đại',
    'Đặt vé xem phim trực tuyến nhanh chóng tại hệ thống rạp CINEMAVERSE toàn quốc.',
  );
  return (
    <>
      <h1 className="sr-only">CINEMAVERSE</h1>
      <HeroCarousel />
      <QuickBookingBar />
      <MovieCatalogSection limit={8} showMoreButton />
      <CinemaCornerSection />
      <PromoSection />
      <AppDownloadSection />
      <SeoAboutSection />
    </>
  );
}
