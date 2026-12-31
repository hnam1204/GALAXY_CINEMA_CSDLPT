import { useOutletContext } from 'react-router-dom';
import { AdminCatalogTab, AdminOnlyGuard, type AdminOutletContext } from '@/features/admin';

export default function AdminCatalogPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminCatalogTab />
    </AdminOnlyGuard>
  );
}
