import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { getUpcomingVnDates } from '@/shared/lib/dateVn';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { AdminVoucherItem } from '../api/adminApi';
import { useCreateVoucherMutation, useToggleVoucherMutation } from '../model/useAdminQueries';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS, AdminField, AdminModalFrame,
  AdminStatusBadge, formatCurrencyVN, formatDateVN, formatVoucherUsage,
} from './kit';

interface AdminVoucherPanelProps { vouchers: AdminVoucherItem[]; }

export function AdminVoucherPanel({ vouchers }: AdminVoucherPanelProps) {
  const createVoucher = useCreateVoucherMutation();
  const toggleVoucher = useToggleVoucherMutation();
  const today = getUpcomingVnDates(1)[0].value;
  const [scope, setScope] = useState<'ALL' | 'PUBLIC' | 'STARS'>('ALL');
  const [form, setForm] = useState({
    code: '', discountType: 'FIXED' as 'FIXED' | 'PERCENT', value: '20000',
    minOrder: '100000', maxDiscount: '50000', maxUsage: '100', validFrom: today, validTo: today,
  });
  const [editing, setEditing] = useState<AdminVoucherItem | null>(null);
  const [editMax, setEditMax] = useState('100');
  const [editValidTo, setEditValidTo] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const visible = vouchers.filter((v) => scope === 'ALL' || (scope === 'PUBLIC' ? !v.ownerUserId : Boolean(v.ownerUserId)));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setFeedback(null);
    try {
      await createVoucher.mutateAsync({
        code: form.code.trim().toUpperCase(), discountType: form.discountType, value: Number(form.value),
        minOrder: Number(form.minOrder) || 0,
        maxDiscount: form.discountType === 'PERCENT' && Number(form.maxDiscount) > 0 ? Number(form.maxDiscount) : null,
        maxUsage: Number(form.maxUsage), validFrom: form.validFrom, validTo: form.validTo,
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
    <div className="adm-surface space-y-4 rounded-xl border p-5">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase">Tạo Mã Giảm Giá Mới</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminField label="Mã voucher" htmlFor="vc-code" required><input id="vc-code" type="text" required placeholder="Mã (VD: TET2026)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={`${ADM_INPUT_CLS} uppercase`} /></AdminField>
          <AdminField label="Loại giảm giá" htmlFor="vc-type" required>
            <select id="vc-type" value={form.discountType} onChange={(e) => { const t = e.target.value as 'FIXED' | 'PERCENT'; setForm({ ...form, discountType: t, value: t === 'PERCENT' ? '15' : '20000' }); }} className={ADM_SELECT_CLS}>
              <option value="FIXED">Giảm trực tiếp (VNĐ)</option><option value="PERCENT">Giảm theo phần trăm (%)</option>
            </select>
          </AdminField>
          <AdminField label={form.discountType === 'PERCENT' ? 'Mức giảm (%)' : 'Mức giảm (VNĐ)'} htmlFor="vc-val" required><input id="vc-val" type="number" min={form.discountType === 'PERCENT' ? 1 : 1000} max={form.discountType === 'PERCENT' ? 100 : undefined} step={form.discountType === 'PERCENT' ? 1 : 1000} required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Đơn tối thiểu (VNĐ)" htmlFor="vc-min" required><input id="vc-min" type="number" min={0} step={10000} required value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          {form.discountType === 'PERCENT' && <AdminField label="Trần giảm tối đa (VNĐ)" htmlFor="vc-maxd" hint="0 = không giới hạn"><input id="vc-maxd" type="number" min={0} step={5000} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>}
          <AdminField label="Ngày bắt đầu" htmlFor="vc-from" required><input id="vc-from" type="date" required value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Ngày kết thúc" htmlFor="vc-to" required><input id="vc-to" type="date" required value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
          <AdminField label="Giới hạn lượt (0 = KGH)" htmlFor="vc-max" required><input id="vc-max" type="number" min={0} required value={form.maxUsage} onChange={(e) => setForm({ ...form, maxUsage: e.target.value })} className={ADM_INPUT_CLS} /></AdminField>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={createVoucher.isPending} className={ADM_BTN_PRIMARY}>Tạo voucher</button>
          {feedback && <p className={`text-xs font-semibold ${feedback.ok ? 'text-emerald-600' : 'text-red-500'}`}>{feedback.text}</p>}
        </div>
      </form>

      <div className="adm-border flex flex-wrap gap-1.5 border-t pt-4">
        {([['ALL', 'Tất cả'], ['PUBLIC', 'Công khai'], ['STARS', 'Đổi từ Stars']] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setScope(k)} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${scope === k ? 'bg-[#034EA2] text-white' : 'adm-subtle border'}`}>{label}</button>
        ))}
      </div>

      <div className="divide-y divide-[var(--adm-border-subtle)] text-xs">
        {visible.map((v) => (
          <div key={v.code} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-mono font-extrabold">{v.code}</p>
                <span className="font-bold tabular-nums text-[#F58020]">
                  {v.discountType === 'PERCENT' ? `(-${v.value}%${v.maxDiscount ? ` tối đa ${formatCurrencyVN(v.maxDiscount)}` : ''})` : `(-${formatCurrencyVN(v.value)})`}
                </span>
                {v.ownerUserId && <AdminStatusBadge label="Đổi từ Stars" tone="amber" dot={false} />}
              </div>
              <p className="adm-muted mt-0.5 text-[11px] tabular-nums">
                Đơn tối thiểu {formatCurrencyVN(v.minOrder)} · Đã dùng: {formatVoucherUsage(v.usedCount, v.maxUsage)} {v.validTo ? `· Hạn ${formatDateVN(v.validTo)}` : ''}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" aria-label={`Sửa ${v.code}`} onClick={() => { setEditing(v); setEditMax(String(v.maxUsage)); setEditValidTo(v.validTo?.slice(0, 10) ?? ''); }} className={`${ADM_BTN_OUTLINE} p-1.5`}><Pencil className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => handleToggle(v)} className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${v.isActive ? 'adm-badge-emerald' : 'adm-badge-neutral'}`}>{v.isActive ? 'Đang bật' : 'Đã tắt'}</button>
            </div>
          </div>
        ))}
      </div>

      <AdminModalFrame open={Boolean(editing)} onClose={() => setEditing(null)} size="sm" isBusy={toggleVoucher.isPending} title={editing ? `Cập nhật ${editing.code}` : ''} footer={<><button type="button" onClick={() => setEditing(null)} className={ADM_BTN_OUTLINE}>Hủy</button><button type="submit" form="admin-edit-voucher-form" disabled={toggleVoucher.isPending} className={ADM_BTN_PRIMARY}>Lưu</button></>}>
        <form id="admin-edit-voucher-form" onSubmit={saveEdit} className="space-y-4">
          <AdminField label="Giới hạn lượt dùng tối đa" htmlFor="ev-max" required hint="Nhập 0 nếu không giới hạn lượt dùng.">
            <input id="ev-max" type="number" min={0} required value={editMax} onChange={(e) => setEditMax(e.target.value)} className={ADM_INPUT_CLS} />
          </AdminField>
          <AdminField label="Ngày hết hạn" htmlFor="ev-to" hint="Để trống nếu không thay đổi ngày hết hạn hiện tại.">
            <input id="ev-to" type="date" value={editValidTo} onChange={(e) => setEditValidTo(e.target.value)} className={ADM_INPUT_CLS} />
          </AdminField>
        </form>
      </AdminModalFrame>
    </div>
  );
}
