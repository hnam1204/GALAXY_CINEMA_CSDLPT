import { useOutletContext } from 'react-router-dom';
import { AdminShowtimesView, type AdminOutletContext } from '@/features/admin';

export default function AdminShowtimesPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return <AdminShowtimesView isAdmin={isAdmin} />;
}
