import { useOutletContext } from 'react-router-dom';
import { AdminCinemasView, AdminOnlyGuard, type AdminOutletContext } from '@/features/admin';

export default function AdminCinemasPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminCinemasView />
    </AdminOnlyGuard>
  );
}
