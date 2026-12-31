import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';

export function MainLayout() {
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
