import { Navigate, Outlet } from 'react-router-dom';
import { useCurrentUser } from '@/features/auth';
import { Header } from './Header';
import { Footer } from './Footer';

export function MainLayout() {
  const { data: user } = useCurrentUser();

  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'STAFF') return <Navigate to="/admin/checkin" replace />;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <Header />
      <main className="min-h-[100dvh] flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
