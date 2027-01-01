import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { formatCurrency } from '@/shared/lib/format';
import type { AdminVoucherItem } from '../api/adminApi';
import { useCreateVoucherMutation, useToggleVoucherMutation } from '../model/useAdminQueries';

interface AdminVoucherPanelProps { vouchers: AdminVoucherItem[]; }

export function AdminVoucherPanel({ vouchers }: AdminVoucherPanelProps) {
  const createVoucher = useCreateVoucherMutation();
  const toggleVoucher = useToggleVoucherMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [scope, setScope] = useState<'ALL' | 'PUBLIC' | 'STARS'>('ALL');
  const [form, setForm] = useState({ code: '', value: '20000', minOrder: '100000', maxUsage: '100', validFrom: today, validTo: today });
  const [editing, setEditing] = useState<AdminVoucherItem | null>(null);
  const [editMax, setEditMax] = useState('100');
  const [editValidTo, setEditValidTo] = useState(today);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const visible = vouchers.filter((v) => scope === 'ALL' || (scope === 'PUBLIC' ? !v.ownerUserId : Boolean(v.ownerUserId)));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setFeedback(null);
    try {
      await createVoucher.mutateAsync({
        code: form.code.trim().toUpperCase(), discountType: 'FIXED', value: Number(form.value),
        minOrder: Number(form.minOrder), maxUsage: Number(form.maxUsage), validFrom: form.validFrom, validTo: form.validTo,
      });
      setForm({ ...form, code: '' });
      setFeedback({ ok: true, text: 'Đã tạo voucher mới.' });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã tạo voucher mới thành công.' });
    } catch (error) { setFeedback({ ok: false, text: mapApiErrorToFeedback(error).message }); }
  };

  const runToggle = async (code: string, nextActive: boolean) => {
    await toggleVoucher.mutateAsync({ code, isActive: nextActive });
    useFeedbackStore.getState().pushToast({ tone: 'success', message: nextActive ? `Đã bật lại voucher ${code}.` : `Đã tạm tắt voucher ${code}.` });
  };

  const handleToggle = (voucher: AdminVoucherItem) => {
    if (voucher.isActive) {
      useFeedbackStore.getState().openDialog({
        dedupeKey: `TOGGLE_VOUCHER_${voucher.code}`, priority: 1, tone: 'warning',
        title: `Tạm tắt mã voucher ${voucher.code}?`, message: 'Khách hàng sẽ không thể áp dụng mã khuyến mãi này cho đến khi được bật lại.',
        confirmLabel: 'Xác nhận tắt', cancelLabel: 'Giữ nguyên', onConfirm: () => runToggle(voucher.code, false),
      });
      return;
    }
    void runToggle(voucher.code, true).catch((err) => useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message }));
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const origValidTo = editing.validTo?.slice(0, 10) ?? '';
    const nextValidTo = editValidTo && editValidTo !== origValidTo ? editValidTo : undefined;
    try {
      await toggleVoucher.mutateAsync({ code: editing.code, maxUsage: Number(editMax), validTo: nextValidTo });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã cập nhật voucher ${editing.code}.` });
      setEditing(null);
    } catch (err) { useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message }); }
  };

  return (
    <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-sm font-bold uppercase text-[#333333]">Quản Lý Voucher</h3>
        <div className="grid grid-cols-2 gap-2">
          <input type="text" required placeholder="Mã (VD: TET2026)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs uppercase" />
          <input type="number" required placeholder="Giảm (đ)" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
          <input type="date" required value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
          <input type="date" required value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} className="rounded border border-neutral-300 px-3 py-2 text-xs" />
        </div>
        <Button type="submit" size="sm" disabled={createVoucher.isPending}>Tạo voucher</Button>
        {feedback && <p className={`text-xs font-semibold ${feedback.ok ? 'text-emerald-600' : 'text-red-600'}`}>{feedback.text}</p>}
      </form>
      <div className="flex flex-wrap gap-1.5 border-t border-neutral-100 pt-3">
        {([['ALL', 'Tất cả'], ['PUBLIC', 'Công khai'], ['STARS', 'Đổi từ Stars']] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setScope(k)} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${scope === k ? 'bg-[#034EA2] text-white' : 'bg-neutral-100 text-neutral-600'}`}>{label}</button>
        ))}
      </div>
      <div className="divide-y divide-neutral-100 text-xs">
        {visible.map((voucher) => (
          <div key={voucher.code} className="flex items-center justify-between py-2">
            <div>
              <p className="font-bold text-[#333333]">{voucher.code} (-{formatCurrency(voucher.value)}) {voucher.ownerUserId ? <span className="ml-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">Stars</span> : null}</p>
              <p className="text-neutral-500">Đã dùng: {voucher.usedCount}/{voucher.maxUsage} {voucher.validTo ? `· Hạn ${voucher.validTo.slice(0, 10)}` : ''}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label={`Sửa ${voucher.code}`} onClick={() => { setEditing(voucher); setEditMax(String(voucher.maxUsage)); setEditValidTo(voucher.validTo?.slice(0, 10) ?? ''); }} className="rounded border p-1 text-neutral-600"><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => handleToggle(voucher)} className={`rounded px-2.5 py-1 font-bold ${voucher.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'}`}>{voucher.isActive ? 'Đang bật' : 'Đã tắt'}</button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Cập nhật ${editing.code}` : ''}>
        <form onSubmit={saveEdit} className="space-y-3 p-4 text-xs">
          <label className="block space-y-1 font-semibold">Giới hạn lượt dùng tối đa<input type="number" min={0} required value={editMax} onChange={(e) => setEditMax(e.target.value)} className="w-full rounded border px-3 py-2" /></label>
          <label className="block space-y-1 font-semibold">Ngày hết hạn<input type="date" value={editValidTo} onChange={(e) => setEditValidTo(e.target.value)} className="w-full rounded border px-3 py-2" /></label>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Hủy</Button><Button type="submit" size="sm">Lưu</Button></div>
        </form>
      </Modal>
    </div>
  );
}
