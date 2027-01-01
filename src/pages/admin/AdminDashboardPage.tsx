import { useOutletContext } from 'react-router-dom';
import { AdminDashboardTab, type AdminOutletContext } from '@/features/admin';

export default function AdminDashboardPage() {
  const { isAdmin, isDark } = useOutletContext<AdminOutletContext>();
  return <AdminDashboardTab isAdmin={isAdmin} isDark={isDark} />;
}
