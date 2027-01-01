import { useOutletContext } from 'react-router-dom';
import { AdminPageHeader, AdminPaymentAlertsPanel, type AdminOutletContext } from '@/features/admin';

export default function AdminAlertsPage() {
  const { isAdmin } = useOutletContext<AdminOutletContext>();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Cảnh Báo Thanh Toán & Hoàn Tiền"
        description="Hàng đợi đối soát giao dịch SePay thiếu/dư/trễ và xử lý hoàn vé."
      />
      <AdminPaymentAlertsPanel isAdmin={isAdmin} />
    </div>
  );
}
