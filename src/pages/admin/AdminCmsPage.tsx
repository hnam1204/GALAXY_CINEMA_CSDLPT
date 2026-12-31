import { useOutletContext } from 'react-router-dom';
import { AdminCmsView, AdminOnlyGuard, type AdminOutletContext } from '@/features/admin';

export default function AdminCmsPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminCmsView />
    </AdminOnlyGuard>
  );
}
