import { useOutletContext } from 'react-router-dom';
import { AdminOrdersView, type AdminOutletContext } from '@/features/admin';

export default function AdminOrdersPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return <AdminOrdersView isAdmin={isAdmin} />;
}
