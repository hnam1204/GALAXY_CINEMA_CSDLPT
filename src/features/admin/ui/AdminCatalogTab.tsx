import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useAdminVouchers } from '../model/useAdminQueries';
import { AdminVoucherPanel } from './AdminVoucherPanel';
import { AdminComboPanel } from './AdminComboPanel';
import { ADM_BTN_OUTLINE, AdminPageHeader } from './kit';

export function AdminCatalogTab() {
  const [tab, setTab] = useState<'vouchers' | 'combos'>('vouchers');
  const { data: vouchers = [] } = useAdminVouchers(true);

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Quản Lý Combo & Voucher"
        description="Cấu hình sản phẩm bắp nước F&B, mã giảm giá công khai và voucher đổi từ điểm Stars."
        actions={
          <Link to="/admin/showtimes" className={ADM_BTN_OUTLINE}>
            <CalendarDays className="h-3.5 w-3.5 text-[#034EA2]" /> Quản lý lịch chiếu
          </Link>
        }
      />

      <div className="adm-subtle inline-flex rounded-xl border p-1">
        <button
          type="button"
          onClick={() => setTab('vouchers')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${tab === 'vouchers' ? 'bg-[#034EA2] text-white shadow-xs' : 'adm-muted hover:text-[#034EA2]'}`}
        >
          Mã Giảm Giá (Voucher)
        </button>
        <button
          type="button"
          onClick={() => setTab('combos')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${tab === 'combos' ? 'bg-[#034EA2] text-white shadow-xs' : 'adm-muted hover:text-[#034EA2]'}`}
        >
          Combo Bắp Nước
        </button>
      </div>

      {tab === 'vouchers' ? <AdminVoucherPanel vouchers={vouchers} /> : <AdminComboPanel />}
    </div>
  );
}
