import { useOutletContext } from 'react-router-dom';
import { AdminOnlyGuard, AdminWebhooksView, type AdminOutletContext } from '@/features/admin';

export default function AdminWebhooksPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminWebhooksView />
    </AdminOnlyGuard>
  );
}
