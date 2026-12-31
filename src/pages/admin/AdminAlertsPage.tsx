import { useOutletContext } from 'react-router-dom';
import { AdminPaymentAlertsPanel, type AdminOutletContext } from '@/features/admin';
import { SectionHeading } from '@/shared/ui/SectionHeading';

export default function AdminAlertsPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <div className="space-y-4">
      <SectionHeading title="CẢNH BÁO THANH TOÁN & HOÀN TIỀN" as="h1" />
      <AdminPaymentAlertsPanel isAdmin={isAdmin} />
    </div>
  );
}
