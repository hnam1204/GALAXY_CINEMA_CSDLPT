import { useState } from 'react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import {
  useAdminOrderDetail,
  useCancelAdminOrderMutation,
  useRefundAdminOrderMutation,
} from '../../model/useAdminOrdersQueries';
import {
  ADM_BTN_OUTLINE, ADM_BTN_PRIMARY, ADM_INPUT_CLS, AdminModalFrame,
  OrderStatusBadge, formatCurrencyVN, formatDateVN, formatRoomDisplay,
} from '../kit';

interface AdminOrderDetailModalProps {
  bookingCode: string | null;
  isAdmin: boolean;
  onClose: () => void;
}

export function AdminOrderDetailModal({ bookingCode, isAdmin, onClose }: AdminOrderDetailModalProps) {
  const { data, isLoading, isError, error, refetch } = useAdminOrderDetail(bookingCode);
  const cancelMut = useCancelAdminOrderMutation();
  const refundMut = useRefundAdminOrderMutation();
  const [actionMode, setActionMode] = useState<'cancel' | 'refund' | null>(null);
  const [reason, setReason] = useState('');
  const [refundRef, setRefundRef] = useState('');

  const handleClose = () => { setActionMode(null); setReason(''); setRefundRef(''); onClose(); };

  const submitAction = async () => {
    if (!data || reason.trim().length < 5) return;
    try {
      if (actionMode === 'cancel') {
        await cancelMut.mutateAsync({ code: data.bookingCode, reason: reason.trim() });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã hủy đơn ${data.bookingCode}.` });
      } else if (actionMode === 'refund') {
        await refundMut.mutateAsync({ code: data.bookingCode, reason: reason.trim(), refundReference: refundRef.trim() || undefined });
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã hoàn vé ${data.bookingCode}, nhả ghế và đảo điểm Stars.` });
      }
      setActionMode(null); setReason(''); setRefundRef('');
    } catch (err) {
      useFeedbackStore.getState().pushToast({ tone: 'danger', message: mapApiErrorToFeedback(err).message });
    }
  };

  return (
    <AdminModalFrame
      open={Boolean(bookingCode)} onClose={handleClose} size="lg"
      isBusy={cancelMut.isPending || refundMut.isPending}
      title={bookingCode ? `Chi tiết đơn ${bookingCode}` : ''}
      footer={<button type="button" onClick={handleClose} className={ADM_BTN_OUTLINE}>Đóng</button>}
    >
      {isLoading ? <QueryLoadingState /> : isError || !data ? (
        <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="adm-subtle grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-[#034EA2]">{data.movieName}</p>
              <p className="font-semibold">{formatRoomDisplay(data.cinemaName, data.roomName, data.format).primary}</p>
              <p className="tabular-nums">Suất chiếu: <strong>{formatDateVN(data.showDate)} · {data.showTime}</strong></p>
              <p>Ghế: <strong className="font-mono text-[#034EA2]">{data.seats.join(', ') || '—'}</strong></p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2"><span>Trạng thái:</span><OrderStatusBadge status={data.status} /></div>
              <p>Soát vé: <strong>{data.checkedInAt ? `Đã soát (${formatDateVN(data.checkedInAt)})` : 'Chưa soát'}</strong></p>
              {data.checkinNote && <p>Ghi chú soát vé: {data.checkinNote}</p>}
              {isAdmin && data.customerName && <p>Khách hàng: <strong>{data.customerName}</strong> ({data.customerPhone || data.customerEmail || '—'})</p>}
            </div>
          </div>

          {data.combos.length > 0 && (
            <div className="adm-surface rounded-xl border p-3.5">
              <p className="adm-muted mb-1.5 text-[11px] font-bold uppercase">Combo bắp nước</p>
              {data.combos.map((c) => (
                <div key={c.name} className="flex justify-between py-0.5 tabular-nums">
                  <span>{c.quantity}× {c.name}</span>
                  {isAdmin && <strong>{formatCurrencyVN(c.quantity * c.unitPrice)}</strong>}
                </div>
              ))}
            </div>
          )}

          {isAdmin && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="adm-surface space-y-1 rounded-xl border p-3.5 tabular-nums">
                <p className="adm-muted text-[11px] font-bold uppercase">Cấu thành giá</p>
                <div className="flex justify-between"><span>Tiền vé</span><strong>{formatCurrencyVN(data.ticketSubtotal ?? 0)}</strong></div>
                <div className="flex justify-between"><span>Tiền combo</span><strong>{formatCurrencyVN(data.comboSubtotal ?? 0)}</strong></div>
                <div className="flex justify-between text-emerald-600"><span>Giảm giá {data.voucherCode ? `(${data.voucherCode})` : ''}</span><strong>-{formatCurrencyVN(data.discountAmount ?? 0)}</strong></div>
                <div className="adm-border flex justify-between border-t pt-1.5 font-extrabold text-[#F58020]"><span>Tổng đơn</span><span>{formatCurrencyVN(data.totalAmount ?? 0)}</span></div>
              </div>
              <div className="adm-surface space-y-1 rounded-xl border p-3.5 tabular-nums">
                <p className="adm-muted text-[11px] font-bold uppercase">Giao dịch &amp; Stars</p>
                {(data.paymentTransactions ?? []).length === 0 ? <p className="adm-muted">Chưa có giao dịch SePay.</p> : data.paymentTransactions?.map((tx) => (
                  <p key={tx.id} className="flex justify-between"><span>{tx.status}</span><strong>{formatCurrencyVN(tx.amount)}</strong></p>
                ))}
                {(data.starsLedger ?? []).map((sl) => (
                  <p key={sl.id} className="flex justify-between text-[11px]"><span>Stars ({sl.type})</span><strong>{sl.delta > 0 ? `+${sl.delta}` : sl.delta} ★</strong></p>
                ))}
              </div>
            </div>
          )}

          {isAdmin && !actionMode && (data.status === 'PENDING' || (data.status === 'PAID' && !data.checkedInAt)) && (
            <div className="adm-border flex flex-wrap gap-2 border-t pt-3">
              {data.status === 'PENDING' && <button type="button" onClick={() => setActionMode('cancel')} className={ADM_BTN_OUTLINE}>Hủy đơn này</button>}
              {data.status === 'PAID' && !data.checkedInAt && <button type="button" onClick={() => setActionMode('refund')} className={ADM_BTN_PRIMARY}>Ghi nhận hoàn vé</button>}
            </div>
          )}

          {isAdmin && actionMode && (
            <div className="space-y-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
              <p className="font-bold text-amber-700">
                {actionMode === 'cancel' ? 'Xác nhận hủy đơn chờ thanh toán (nhả ghế ngay)' : 'Cảnh báo: Hoàn vé sẽ hủy QR, nhả ghế và thu hồi điểm Stars đã tích!'}
              </p>
              <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Nhập lý do thao tác (tối thiểu 5 ký tự)..." className={ADM_INPUT_CLS} />
              {actionMode === 'refund' && (
                <input type="text" value={refundRef} onChange={(e) => setRefundRef(e.target.value)} placeholder="Mã giao dịch hoàn tiền ngân hàng (tùy chọn)" className={ADM_INPUT_CLS} />
              )}
              <div className="flex gap-2">
                <button type="button" disabled={reason.trim().length < 5 || cancelMut.isPending || refundMut.isPending} onClick={() => void submitAction()} className={ADM_BTN_PRIMARY}>
                  {actionMode === 'cancel' ? 'Xác nhận hủy đơn' : 'Xác nhận hoàn vé'}
                </button>
                <button type="button" onClick={() => setActionMode(null)} className={ADM_BTN_OUTLINE}>Hủy bỏ</button>
              </div>
            </div>
          )}
        </>
      )}
    </AdminModalFrame>
  );
}
