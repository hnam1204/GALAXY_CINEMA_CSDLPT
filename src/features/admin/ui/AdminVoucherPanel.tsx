import { useState } from 'react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { Button } from '@/shared/ui/Button';
import { formatCurrency } from '@/shared/lib/format';
import type { AdminVoucherItem } from '../api/adminApi';
import { useCreateVoucherMutation, useToggleVoucherMutation } from '../model/useAdminQueries';

interface AdminVoucherPanelProps {
  vouchers: AdminVoucherItem[];
}

export function AdminVoucherPanel({ vouchers }: AdminVoucherPanelProps) {
  const createVoucher = useCreateVoucherMutation();
  const toggleVoucher = useToggleVoucherMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [form, setForm] = useState({ code: '', value: '20000', minOrder: '100000', maxUsage: '100', validFrom: today, validTo: today });
  const [message, setMessage] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');
    try {
      await createVoucher.mutateAsync({
        code: form.code.trim().toUpperCase(),
        discountType: 'FIXED',
        value: Number(form.value),
        minOrder: Number(form.minOrder),
        maxUsage: Number(form.maxUsage),
        validFrom: form.validFrom,
        validTo: form.validTo,
      });
      setForm({ ...form, code: '' });
      setMessage('Đã tạo voucher mới.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Lỗi tạo voucher.');
    }
  };
  return (
    <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-sm font-bold uppercase text-[#333333]">Quản Lý Voucher</h3>
        <div className="grid grid-cols-2 gap-2">
          <input type="text" required placeholder="Mã (VD: TET2026)" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs uppercase" />
          <input type="number" required placeholder="Giảm (đ)" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
          <input type="date" required value={form.validFrom} onChange={(event) => setForm({ ...form, validFrom: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
          <input type="date" required value={form.validTo} onChange={(event) => setForm({ ...form, validTo: event.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
        </div>
        <Button type="submit" size="sm" disabled={createVoucher.isPending}>Tạo voucher</Button>
        {message && <p className="text-xs font-semibold text-[#034ea2]">{message}</p>}
      </form>
      <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2 text-xs">
        {vouchers.map((voucher) => (
          <div key={voucher.code} className="flex items-center justify-between py-2">
            <div>
              <p className="font-bold text-[#333333]">{voucher.code} (-{formatCurrency(voucher.value)})</p>
              <p className="text-neutral-500">Đã dùng: {voucher.usedCount}/{voucher.maxUsage}</p>
            </div>
            <button type="button" onClick={() => toggleVoucher.mutate({ code: voucher.code, isActive: !voucher.isActive })} className={`rounded px-2.5 py-1 font-bold ${voucher.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'}`}>
              {voucher.isActive ? 'Đang bật' : 'Đã tắt'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
