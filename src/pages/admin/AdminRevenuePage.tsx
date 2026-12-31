import { useOutletContext } from 'react-router-dom';
import { AdminOnlyGuard, AdminRevenueView, type AdminOutletContext } from '@/features/admin';

export default function AdminRevenuePage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminRevenueView />
    </AdminOnlyGuard>
  );
}
