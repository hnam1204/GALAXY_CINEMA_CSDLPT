import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { GalaxyLoader } from '@/shared/ui/GalaxyLoader';
import { RouteErrorFallback } from '@/shared/ui/RouteErrorFallback';
import { ROUTES } from '@/shared/config/constants';

const HomePage = lazy(() => import('@/pages/HomePage'));
const MoviesListPage = lazy(() => import('@/pages/MoviesListPage'));
const MovieDetailPage = lazy(() => import('@/pages/MovieDetailPage'));
const CinemasPage = lazy(() => import('@/pages/CinemasPage'));
const PremiumHallPage = lazy(() => import('@/pages/PremiumHallPage'));
const PromotionsPage = lazy(() => import('@/pages/PromotionsPage'));
const PromoDetailPage = lazy(() => import('@/pages/PromoDetailPage'));
const ReviewsPage = lazy(() => import('@/pages/ReviewsPage'));
const ArticleDetailPage = lazy(() => import('@/pages/ArticleDetailPage'));
const BookingPage = lazy(() => import('@/pages/BookingPage'));
const MemberPage = lazy(() => import('@/pages/MemberPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const U22Page = lazy(() => import('@/pages/U22Page'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function PageFallback() {
  return <GalaxyLoader />;
}

const withSuspense = (el: React.ReactNode) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { path: ROUTES.home, element: withSuspense(<HomePage />) },
      { path: ROUTES.showing, element: withSuspense(<MoviesListPage defaultTab="showing" />) },
      {
        path: ROUTES.comingSoon,
        element: withSuspense(<MoviesListPage defaultTab="comingSoon" />),
      },
      { path: `${ROUTES.movieDetail}/:slug`, element: withSuspense(<MovieDetailPage />) },
      { path: ROUTES.cinemas, element: withSuspense(<CinemasPage />) },
      { path: ROUTES.premiumHall, element: withSuspense(<PremiumHallPage />) },
      { path: `${ROUTES.cinemas}/:slug`, element: withSuspense(<CinemasPage />) },
      { path: ROUTES.u22, element: withSuspense(<U22Page />) },
      { path: ROUTES.faq, element: withSuspense(<FaqPage />) },
      { path: ROUTES.promotions, element: withSuspense(<PromotionsPage />) },
      { path: `${ROUTES.promotions}/:slug`, element: withSuspense(<PromoDetailPage />) },
      { path: ROUTES.reviews, element: withSuspense(<ReviewsPage />) },
      { path: `${ROUTES.reviews}/:slug`, element: withSuspense(<ArticleDetailPage />) },
      { path: ROUTES.booking, element: withSuspense(<BookingPage />) },
      { path: ROUTES.member, element: withSuspense(<MemberPage />) },
      { path: ROUTES.admin, element: withSuspense(<AdminPage />) },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
]);
