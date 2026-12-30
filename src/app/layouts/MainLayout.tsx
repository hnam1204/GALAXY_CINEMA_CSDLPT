import { Outlet } from 'react-router-dom';
import { AuthModal } from '@/features/auth';
import { RouteProgressBar } from '@/shared/ui/RouteProgressBar';
import { Header } from './Header';
import { Footer } from './Footer';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <RouteProgressBar />
      <Header />
      <main className="min-h-[75vh] flex-1">
        <Outlet />
      </main>
      <Footer />
      <AuthModal />
    </div>
  );
}
