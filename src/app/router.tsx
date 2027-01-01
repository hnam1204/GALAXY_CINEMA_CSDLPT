import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { RootShell } from './layouts/RootShell';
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
const U22Page = lazy(() => import('@/pages/U22Page'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const AdminShellPage = lazy(() => import('@/pages/admin/AdminShellPage'));
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage'));
const AdminRevenuePage = lazy(() => import('@/pages/admin/AdminRevenuePage'));
const AdminCheckinPage = lazy(() => import('@/pages/admin/AdminCheckinPage'));
const AdminAlertsPage = lazy(() => import('@/pages/admin/AdminAlertsPage'));
const AdminCatalogPage = lazy(() => import('@/pages/admin/AdminCatalogPage'));
const AdminMoviesPage = lazy(() => import('@/pages/admin/AdminMoviesPage'));
const AdminCinemasPage = lazy(() => import('@/pages/admin/AdminCinemasPage'));
const AdminShowtimesPage = lazy(() => import('@/pages/admin/AdminShowtimesPage'));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'));
const AdminCmsPage = lazy(() => import('@/pages/admin/AdminCmsPage'));
const AdminWebhooksPage = lazy(() => import('@/pages/admin/AdminWebhooksPage'));
const AdminAuditPage = lazy(() => import('@/pages/admin/AdminAuditPage'));

function PageFallback() {
  return <GalaxyLoader />;
}

const withSuspense = (el: React.ReactNode) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;

export const router = createBrowserRouter([
  {
    element: <RootShell />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: '/admin/login',
        element: withSuspense(<AdminLoginPage />),
      },
      {
        path: ROUTES.admin,
        element: withSuspense(<AdminShellPage />),
        children: [
          { index: true, element: <Navigate to="/admin/dashboard" replace /> },
          { path: 'dashboard', element: withSuspense(<AdminDashboardPage />) },
          { path: 'orders', element: withSuspense(<AdminOrdersPage />) },
          { path: 'revenue', element: withSuspense(<AdminRevenuePage />) },
          { path: 'checkin', element: withSuspense(<AdminCheckinPage />) },
          { path: 'alerts', element: withSuspense(<AdminAlertsPage />) },
          { path: 'movies', element: withSuspense(<AdminMoviesPage />) },
          { path: 'cinemas', element: withSuspense(<AdminCinemasPage />) },
          { path: 'showtimes', element: withSuspense(<AdminShowtimesPage />) },
          { path: 'catalog', element: withSuspense(<AdminCatalogPage />) },
          { path: 'users', element: withSuspense(<AdminUsersPage />) },
          { path: 'cms', element: withSuspense(<AdminCmsPage />) },
          { path: 'webhooks', element: withSuspense(<AdminWebhooksPage />) },
          { path: 'audit', element: withSuspense(<AdminAuditPage />) },
          { path: '*', element: <Navigate to="/admin/dashboard" replace /> },
        ],
      },
      {
        element: <MainLayout />,
        children: [
          { path: ROUTES.home, element: withSuspense(<HomePage />) },
          { path: ROUTES.showing, element: withSuspense(<MoviesListPage defaultTab="showing" />) },
          { path: ROUTES.comingSoon, element: withSuspense(<MoviesListPage defaultTab="comingSoon" />) },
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
          { path: '*', element: withSuspense(<NotFoundPage />) },
        ],
      },
    ],
  },
]);
