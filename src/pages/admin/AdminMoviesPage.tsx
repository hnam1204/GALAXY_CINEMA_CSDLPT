import { useOutletContext } from 'react-router-dom';
import { AdminMoviesView, AdminOnlyGuard, type AdminOutletContext } from '@/features/admin';

export default function AdminMoviesPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminMoviesView />
    </AdminOnlyGuard>
  );
}
