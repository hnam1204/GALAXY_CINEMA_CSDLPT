import { useOutletContext } from 'react-router-dom';
import { AdminAuditView, AdminOnlyGuard, type AdminOutletContext } from '@/features/admin';

export default function AdminAuditPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminAuditView />
    </AdminOnlyGuard>
  );
}
