import { useOutletContext } from 'react-router-dom';
import { AdminOnlyGuard, AdminUsersView, type AdminOutletContext } from '@/features/admin';

export default function AdminUsersPage() {
  const { user, isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <AdminOnlyGuard isAdmin={isAdmin}>
      <AdminUsersView currentUserId={user.id} />
    </AdminOnlyGuard>
  );
}
