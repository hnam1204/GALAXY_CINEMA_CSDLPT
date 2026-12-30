import { TicketPercent } from 'lucide-react';

interface Props {
  value: string;
  message: string;
  discount: number;
  pending: boolean;
  onChange: (value: string) => void;
  onApply: () => void;
}

export function Step4VoucherPanel({ value, message, discount, pending, onChange, onApply }: Props) {
  return (
    <div className="space-y-3 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
      <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]"><TicketPercent className="h-5 w-5 text-[#f58020]" />Mã Khuyến Mãi</h3>
      <div className="flex gap-2"><input type="text" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Nhập mã giảm giá" className="flex-1 rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]" />
        <button type="button" disabled={pending} onClick={onApply} className="rounded bg-[#034ea2] px-4 py-2 text-xs font-bold text-white hover:bg-[#023b7d] disabled:opacity-50">{pending ? 'Đang kiểm tra...' : 'Áp dụng'}</button></div>
      {message && <p className={`text-xs font-medium ${discount > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{message}</p>}
    </div>
  );
}
