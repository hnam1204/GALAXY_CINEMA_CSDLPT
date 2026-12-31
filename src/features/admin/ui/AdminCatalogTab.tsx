import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useAdminVouchers } from '../model/useAdminQueries';
import { AdminVoucherPanel } from './AdminVoucherPanel';
import { AdminComboPanel } from './AdminComboPanel';

export function AdminCatalogTab() {
  const [tab, setTab] = useState<'vouchers' | 'combos'>('vouchers');
  const { data: vouchers = [] } = useAdminVouchers(true);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('vouchers')}
            className={`rounded-md px-3.5 py-2 text-xs font-bold ${tab === 'vouchers' ? 'bg-[#034EA2] text-white' : 'bg-neutral-100 text-neutral-700'}`}
          >
            Mã Giảm Giá (Voucher)
          </button>
          <button
            type="button"
            onClick={() => setTab('combos')}
            className={`rounded-md px-3.5 py-2 text-xs font-bold ${tab === 'combos' ? 'bg-[#034EA2] text-white' : 'bg-neutral-100 text-neutral-700'}`}
          >
            Combo Bắp Nước
          </button>
        </div>
        <Link to="/admin/showtimes" className="inline-flex items-center gap-1.5 rounded border border-neutral-300 px-3 py-1.5 text-xs font-bold text-[#034EA2] hover:bg-blue-50">
          <CalendarDays className="h-3.5 w-3.5" /> Quản lý lịch chiếu
        </Link>
      </div>

      {tab === 'vouchers' ? <AdminVoucherPanel vouchers={vouchers} /> : <AdminComboPanel />}
    </div>
  );
}
