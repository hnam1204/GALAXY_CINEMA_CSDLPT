import { useState } from 'react';
import { Lock, Shield, Sparkles, Unlock } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import {
  useAdjustUserStarsMutation, useAdminUserDetail, useUpdateUserRoleMutation, useUpdateUserStatusMutation,
} from '../../model/useAdminUsersCmsQueries';
import {
  ADM_BTN_NAVY, ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, ADM_SELECT_CLS,
  AdminModalFrame, AdminStatusBadge, OrderStatusBadge, formatCurrencyVN, formatDateVN, formatNumberVN,
} from '../kit';

interface Props { userId: string | null; currentUserId: string; onClose: () => void; }

export function AdminUserDetailModal({ userId, currentUserId, onClose }: Props) {
  const { data, isLoading } = useAdminUserDetail(userId);
  const [tab, setTab] = useState<'stars' | 'bookings' | 'vouchers'>('stars');
  const [mode, setMode] = useState<'none' | 'role' | 'stars'>('none');
  const [nextRole, setNextRole] = useState<'MEMBER' | 'STAFF' | 'ADMIN'>('MEMBER');
  const [delta, setDelta] = useState('50'); const [reason, setReason] = useState('');
  const statusMut = useUpdateUserStatusMutation(); const roleMut = useUpdateUserRoleMutation(); const starsMut = useAdjustUserStarsMutation();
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
    try { await roleMut.mutateAsync({ id: data.id, role: nextRole, reason }); toast('success', `Đã chuyển vai trò sang ${nextRole}.`); setMode('none'); setReason(''); }
    catch (err) { toast('danger', mapApiErrorToFeedback(err).message); }
  };

  const submitStars = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    try { const n = Number(delta); await starsMut.mutateAsync({ id: data.id, delta: n, reason }); toast('success', `Đã điều chỉnh ${n > 0 ? `+${n}` : n} Stars.`); setMode('none'); setReason(''); }
    catch (err) { toast('danger', mapApiErrorToFeedback(err).message); }
  };

  return (
    <AdminModalFrame
      open={Boolean(userId)} onClose={onClose} size="lg"
      title={data ? `Hồ sơ: ${data.name}` : 'Chi tiết thành viên'}
      subtitle={data?.email}
      footer={<button type="button" onClick={onClose} className={ADM_BTN_OUTLINE}>Đóng</button>}
    >
      {isLoading || !data ? <p className="adm-muted py-6 text-center">Đang tải hồ sơ...</p> : (
        <div className="space-y-4">
          <div className="adm-subtle grid grid-cols-2 gap-3 rounded-xl border p-3.5 sm:grid-cols-4">
            <div><p className="adm-muted text-[11px]">Vai trò</p><p className="mt-0.5 font-extrabold text-[#034EA2]">{data.role}</p></div>
            <div><p className="adm-muted text-[11px]">Hạng / Chi tiêu</p><p className="mt-0.5 font-bold tabular-nums">{data.tier} · {formatCurrencyVN(data.annualSpend)}</p></div>
            <div><p className="adm-muted text-[11px]">Stars khả dụng</p><p className="mt-0.5 font-extrabold tabular-nums text-[#F58020]">{formatNumberVN(data.availableStars)} ★</p></div>
            <div><p className="adm-muted text-[11px]">Trạng thái</p><div className="mt-0.5"><AdminStatusBadge label={data.isActive ? 'Hoạt động' : 'Đã khóa'} tone={data.isActive ? 'emerald' : 'red'} /></div></div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setMode(mode === 'stars' ? 'none' : 'stars'); setReason(''); }} className={ADM_BTN_PRIMARY}><Sparkles className="h-3.5 w-3.5" /> Điều chỉnh Stars</button>
            {!isSelf && (
              <>
                <button type="button" onClick={() => { setNextRole(data.role); setMode(mode === 'role' ? 'none' : 'role'); setReason(''); }} className={ADM_BTN_NAVY}><Shield className="h-3.5 w-3.5" /> Đổi vai trò</button>
                <button type="button" onClick={toggleStatus} className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold ${data.isActive ? 'border-red-500/40 text-red-600 hover:bg-red-500/10' : 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10'}`}>
                  {data.isActive ? <><Lock className="h-3.5 w-3.5" /> Khóa tài khoản</> : <><Unlock className="h-3.5 w-3.5" /> Mở khóa tài khoản</>}
                </button>
              </>
            )}
          </div>

          {mode === 'role' && (
            <form onSubmit={submitRole} className="adm-subtle space-y-2.5 rounded-xl border border-blue-500/30 p-3.5">
              <p className="font-bold text-[#034EA2]">Đổi vai trò (sẽ đăng xuất toàn bộ phiên cũ)</p>
              <div className="flex flex-wrap gap-2">
                <select value={nextRole} onChange={(e) => setNextRole(e.target.value as 'MEMBER' | 'STAFF' | 'ADMIN')} className={`${ADM_SELECT_CLS} w-32`}>
                  <option value="MEMBER">MEMBER</option><option value="STAFF">STAFF</option><option value="ADMIN">ADMIN</option>
                </select>
                <input required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do đổi vai trò (>= 5 ký tự)" className={`${ADM_INPUT_CLS} min-w-44 flex-1`} />
                <button type="submit" disabled={roleMut.isPending} className={ADM_BTN_NAVY}>Lưu</button>
              </div>
            </form>
          )}
          {mode === 'stars' && (
            <form onSubmit={submitStars} className="adm-subtle space-y-2.5 rounded-xl border border-orange-500/30 p-3.5">
              <p className="font-bold text-[#F58020]">Điều chỉnh điểm Stars (+/-)</p>
              <div className="flex flex-wrap gap-2">
                <input type="number" required value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="VD: 50 hoặc -20" className={`${ADM_INPUT_CLS} w-28`} />
                <input required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do CSKH (>= 5 ký tự)" className={`${ADM_INPUT_CLS} min-w-44 flex-1`} />
                <button type="submit" disabled={starsMut.isPending} className={ADM_BTN_PRIMARY}>Xác nhận</button>
              </div>
            </form>
          )}

          <div className="adm-border flex flex-wrap gap-1.5 border-b pb-2.5">
            {([['stars', `Lịch sử Stars (${data.starsHistory.length})`], ['bookings', `Đơn gần đây (${data.recentBookings.length})`], ['vouchers', `E-Voucher (${data.redeemedVouchers.length})`]] as const).map(([id, lbl]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${tab === id ? 'bg-[#034EA2] text-white' : 'adm-subtle border'}`}>{lbl}</button>
            ))}
          </div>

          {tab === 'stars' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.starsHistory.map((s) => (
                <div key={s.id} className="adm-surface flex items-center justify-between rounded-lg border px-3 py-2">
                  <div><p className="font-semibold">{s.displayRef}</p><p className="adm-muted text-[10px]">{s.type} · {s.createdAt}</p></div>
                  <span className={`font-extrabold tabular-nums ${s.delta >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{s.delta >= 0 ? `+${s.delta}` : s.delta} ★</span>
                </div>
              ))}
            </div>
          )}
          {tab === 'bookings' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.recentBookings.map((b) => (
                <div key={b.id} className="adm-surface flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                  <div><p className="font-bold">{b.bookingCode} · {b.movieName}</p><p className="adm-muted text-[10px] tabular-nums">{formatDateVN(b.date)} {b.time}</p></div>
                  <div className="flex items-center gap-2"><OrderStatusBadge status={b.status} /><span className="font-bold tabular-nums">{formatCurrencyVN(b.totalAmount)}</span></div>
                </div>
              ))}
            </div>
          )}
          {tab === 'vouchers' && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {data.redeemedVouchers.length === 0 && <p className="adm-muted py-3 text-center">Chưa có E-Voucher cá nhân.</p>}
              {data.redeemedVouchers.map((v) => (
                <div key={v.code} className="adm-surface flex items-center justify-between rounded-lg border px-3 py-2">
                  <div><p className="font-mono font-bold">{v.code} (-{formatCurrencyVN(v.discountValue)})</p><p className="adm-muted text-[10px] tabular-nums">Đơn tối thiểu {formatCurrencyVN(v.minOrder)} · {v.expiresAt ? `HSD ${formatDateVN(v.expiresAt)}` : 'Không giới hạn'}</p></div>
                  <AdminStatusBadge label={!v.isActive ? 'Đã tắt' : v.isUsed ? 'Đã dùng' : v.isExpired ? 'Hết hạn' : 'Khả dụng'} tone={!v.isActive || v.isUsed ? 'neutral' : v.isExpired ? 'red' : 'emerald'} dot={false} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminModalFrame>
  );
}
