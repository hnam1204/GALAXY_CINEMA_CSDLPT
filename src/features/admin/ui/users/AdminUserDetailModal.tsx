import { useState } from 'react';
import { Lock, Shield, Sparkles, Unlock } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { formatCurrency } from '@/shared/lib/format';
import { Modal } from '@/shared/ui/Modal';
import {
  useAdjustUserStarsMutation, useAdminUserDetail, useUpdateUserRoleMutation, useUpdateUserStatusMutation,
} from '../../model/useAdminUsersCmsQueries';

interface Props { userId: string | null; currentUserId: string; onClose: () => void; }

export function AdminUserDetailModal({ userId, currentUserId, onClose }: Props) {
  const { data, isLoading } = useAdminUserDetail(userId);
  const [tab, setTab] = useState<'stars' | 'bookings' | 'vouchers'>('stars');
  const [mode, setMode] = useState<'none' | 'role' | 'stars'>('none');
  const [nextRole, setNextRole] = useState<'MEMBER' | 'STAFF' | 'ADMIN'>('MEMBER');
  const [delta, setDelta] = useState('50');
  const [reason, setReason] = useState('');
  const statusMut = useUpdateUserStatusMutation();
  const roleMut = useUpdateUserRoleMutation();
  const starsMut = useAdjustUserStarsMutation();
  const isSelf = Boolean(userId && userId === currentUserId);

  const toast = (tone: 'success' | 'danger', message: string) => useFeedbackStore.getState().pushToast({ tone, message });

  const toggleStatus = () => {
    if (!data) return;
    const locking = data.isActive;
    useFeedbackStore.getState().openDialog({
      tone: locking ? 'danger' : 'info',
      title: locking ? 'Khóa tài khoản người dùng' : 'Mở khóa tài khoản',
      message: locking ? `Khóa tài khoản ${data.email}? Mọi phiên đăng nhập sẽ bị thu hồi ngay.` : `Mở khóa lại tài khoản ${data.email}?`,
      confirmLabel: locking ? 'Xác nhận khóa' : 'Mở khóa', cancelLabel: 'Hủy',
      inputConfig: locking ? { label: 'Lý do khóa tài khoản', placeholder: 'VD: Vi phạm chính sách giao dịch', minLength: 5 } : undefined,
      onConfirm: async (val) => {
        try {
          await statusMut.mutateAsync({ id: data.id, isActive: !locking, reason: val });
          toast('success', locking ? 'Đã khóa tài khoản & thu hồi phiên.' : 'Đã mở khóa tài khoản.');
        } catch (err) { toast('danger', mapApiErrorToFeedback(err).message); }
      },
    });
  };

  const submitRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    try {
      await roleMut.mutateAsync({ id: data.id, role: nextRole, reason });
      toast('success', `Đã chuyển vai trò sang ${nextRole}.`); setMode('none'); setReason('');
    } catch (err) { toast('danger', mapApiErrorToFeedback(err).message); }
  };

  const submitStars = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    try {
      const n = Number(delta);
      await starsMut.mutateAsync({ id: data.id, delta: n, reason });
      toast('success', `Đã điều chỉnh ${n > 0 ? `+${n}` : n} Stars.`); setMode('none'); setReason('');
    } catch (err) { toast('danger', mapApiErrorToFeedback(err).message); }
  };

  return (
    <Modal open={Boolean(userId)} onClose={onClose} title={data ? `Hồ sơ: ${data.name}` : 'Chi tiết thành viên'} maxWidthClass="max-w-2xl">
      {isLoading || !data ? <p className="p-6 text-center text-xs text-neutral-400">Đang tải hồ sơ...</p> : (
        <div className="max-h-[82dvh] space-y-4 overflow-y-auto p-4 text-xs text-[#333333]">
          <div className="grid grid-cols-2 gap-2 rounded-lg border bg-neutral-50 p-3 sm:grid-cols-4">
            <div><p className="text-neutral-500">Vai trò</p><p className="font-extrabold text-[#034EA2]">{data.role}</p></div>
            <div><p className="text-neutral-500">Hạng / Chi tiêu</p><p className="font-bold">{data.tier} • {formatCurrency(data.annualSpend)}</p></div>
            <div><p className="text-neutral-500">Stars khả dụng</p><p className="font-extrabold text-[#F58020]">{data.availableStars} ★</p></div>
            <div><p className="text-neutral-500">Trạng thái</p><p className={`font-bold ${data.isActive ? 'text-emerald-600' : 'text-red-600'}`}>{data.isActive ? 'Hoạt động' : 'Đã khóa'}</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setMode(mode === 'stars' ? 'none' : 'stars'); setReason(''); }} className="inline-flex items-center gap-1 rounded bg-[#F58020] px-3 py-1.5 font-bold text-white"><Sparkles className="h-3.5 w-3.5" /> Điều chỉnh Stars</button>
            {!isSelf && (
              <>
                <button type="button" onClick={() => { setNextRole(data.role); setMode(mode === 'role' ? 'none' : 'role'); setReason(''); }} className="inline-flex items-center gap-1 rounded bg-[#034EA2] px-3 py-1.5 font-bold text-white"><Shield className="h-3.5 w-3.5" /> Đổi vai trò</button>
                <button type="button" onClick={toggleStatus} className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 font-bold ${data.isActive ? 'border-red-300 text-red-600' : 'border-emerald-300 text-emerald-700'}`}>
                  {data.isActive ? <><Lock className="h-3.5 w-3.5" /> Khóa tài khoản</> : <><Unlock className="h-3.5 w-3.5" /> Mở khóa tài khoản</>}
                </button>
              </>
            )}
          </div>
          {mode === 'role' && (
            <form onSubmit={submitRole} className="space-y-2 rounded border border-blue-200 bg-blue-50/50 p-3">
              <p className="font-bold text-[#034EA2]">Đổi vai trò (sẽ đăng xuất toàn bộ phiên cũ)</p>
              <div className="flex flex-wrap gap-2">
                <select value={nextRole} onChange={(e) => setNextRole(e.target.value as 'MEMBER' | 'STAFF' | 'ADMIN')} className="rounded border bg-white px-2.5 py-1.5">
                  <option value="MEMBER">MEMBER</option><option value="STAFF">STAFF</option><option value="ADMIN">ADMIN</option>
                </select>
                <input required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do đổi vai trò (>= 5 ký tự)" className="min-w-48 flex-1 rounded border bg-white px-2.5 py-1.5" />
                <button type="submit" disabled={roleMut.isPending} className="rounded bg-[#034EA2] px-3 py-1.5 font-bold text-white">Lưu</button>
              </div>
            </form>
          )}
          {mode === 'stars' && (
            <form onSubmit={submitStars} className="space-y-2 rounded border border-orange-200 bg-orange-50/50 p-3">
              <p className="font-bold text-[#F58020]">Điều chỉnh điểm Stars (+/-)</p>
              <div className="flex flex-wrap gap-2">
                <input type="number" required value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="VD: 50 hoặc -20" className="w-28 rounded border bg-white px-2.5 py-1.5" />
                <input required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do CSKH (>= 5 ký tự)" className="min-w-48 flex-1 rounded border bg-white px-2.5 py-1.5" />
                <button type="submit" disabled={starsMut.isPending} className="rounded bg-[#F58020] px-3 py-1.5 font-bold text-white">Xác nhận</button>
              </div>
            </form>
          )}
          <div className="flex flex-wrap gap-2 border-b pb-2">
            <button type="button" onClick={() => setTab('stars')} className={`rounded px-3 py-1 font-bold ${tab === 'stars' ? 'bg-[#034EA2] text-white' : 'bg-neutral-100'}`}>Lịch sử Stars ({data.starsHistory.length})</button>
            <button type="button" onClick={() => setTab('bookings')} className={`rounded px-3 py-1 font-bold ${tab === 'bookings' ? 'bg-[#034EA2] text-white' : 'bg-neutral-100'}`}>Đơn gần đây ({data.recentBookings.length})</button>
            <button type="button" onClick={() => setTab('vouchers')} className={`rounded px-3 py-1 font-bold ${tab === 'vouchers' ? 'bg-[#034EA2] text-white' : 'bg-neutral-100'}`}>E-Voucher ({data.redeemedVouchers.length})</button>
          </div>
          {tab === 'stars' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.starsHistory.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded border px-2.5 py-1.5">
                  <div><p className="font-semibold">{s.displayRef}</p><p className="text-[10px] text-neutral-400">{s.type} • {s.createdAt}</p></div>
                  <span className={`font-extrabold ${s.delta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{s.delta >= 0 ? `+${s.delta}` : s.delta} ★</span>
                </div>
              ))}
            </div>
          )}
          {tab === 'bookings' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.recentBookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded border px-2.5 py-1.5">
                  <div><p className="font-bold">{b.bookingCode} • {b.movieName}</p><p className="text-[10px] text-neutral-400">{b.date} {b.time} • {b.status}</p></div>
                  <span className="font-bold">{formatCurrency(b.totalAmount)}</span>
                </div>
              ))}
            </div>
          )}
          {tab === 'vouchers' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.redeemedVouchers.length === 0 && <p className="text-center text-neutral-400 py-3">Chưa có E-Voucher cá nhân.</p>}
              {data.redeemedVouchers.map((v) => (
                <div key={v.code} className="flex items-center justify-between rounded border px-2.5 py-1.5">
                  <div><p className="font-bold">{v.code} (-{formatCurrency(v.discountValue)})</p><p className="text-[10px] text-neutral-400">Đơn tối thiểu {formatCurrency(v.minOrder)} • {v.expiresAt ? `HSD ${v.expiresAt.slice(0, 10)}` : 'Không giới hạn'}</p></div>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${!v.isActive ? 'bg-neutral-100 text-neutral-500' : v.isUsed ? 'bg-neutral-100 text-neutral-500' : v.isExpired ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>{!v.isActive ? 'Đã tắt' : v.isUsed ? 'Đã dùng' : v.isExpired ? 'Hết hạn' : 'Khả dụng'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
