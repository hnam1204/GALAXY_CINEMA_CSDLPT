import { useOutletContext } from 'react-router-dom';
import { AdminCheckinTab, type AdminOutletContext } from '@/features/admin';

export default function AdminCheckinPage() {
  const { user } = useOutletContext<AdminOutletContext>();
  return <AdminCheckinTab role={user.role} />;
}
