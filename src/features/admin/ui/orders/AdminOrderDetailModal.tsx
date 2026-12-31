import { useState } from 'react';
import { formatBookingStatusVi, mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { formatCurrency, formatDateShort } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import {
  useAdminOrderDetail,
  useCancelAdminOrderMutation,
  useRefundAdminOrderMutation,
} from '../../model/useAdminOrdersQueries';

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
    <Modal open={Boolean(bookingCode)} onClose={handleClose} title={bookingCode ? `Chi tiết đơn ${bookingCode}` : ''} maxWidthClass="max-w-2xl">
      <div className="max-h-[80dvh] space-y-4 overflow-y-auto p-5 text-xs text-[#333333]">
        {isLoading ? <QueryLoadingState /> : isError || !data ? (
          <QueryErrorState message={mapApiErrorToFeedback(error).message} onRetry={() => void refetch()} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-[#034EA2]">{data.movieName}</p>
                <p className="font-semibold">{data.cinemaName} · {data.roomName} ({data.format})</p>
                <p>Suất chiếu: <strong>{data.showTime} · {formatDateShort(data.showDate)}</strong></p>
                <p>Ghế: <strong className="text-[#034EA2]">{data.seats.join(', ') || '—'}</strong></p>
              </div>
              <div className="space-y-1">
                <p>Trạng thái: <strong>{formatBookingStatusVi(data.status)}</strong></p>
                <p>Soát vé: <strong>{data.checkedInAt ? `Đã soát (${formatDateShort(data.checkedInAt)})` : 'Chưa soát'}</strong></p>
                {data.checkinNote && <p>Ghi chú soát vé: {data.checkinNote}</p>}
                {isAdmin && data.customerName && <p>Khách hàng: <strong>{data.customerName}</strong> ({data.customerPhone || data.customerEmail || '—'})</p>}
              </div>
            </div>

            {data.combos.length > 0 && (
              <div className="rounded border border-neutral-200 p-3">
                <p className="mb-1.5 font-bold uppercase text-neutral-500">Combo bắp nước</p>
                {data.combos.map((c) => (
                  <div key={c.name} className="flex justify-between py-0.5">
                    <span>{c.quantity}x {c.name}</span>
                    {isAdmin && <strong>{formatCurrency(c.quantity * c.unitPrice)}</strong>}
                  </div>
                ))}
              </div>
            )}

            {isAdmin && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1 rounded border border-neutral-200 p-3">
                  <p className="font-bold uppercase text-neutral-500">Cấu thành giá</p>
                  <div className="flex justify-between"><span>Tiền vé</span><strong>{formatCurrency(data.ticketSubtotal ?? 0)}</strong></div>
                  <div className="flex justify-between"><span>Tiền combo</span><strong>{formatCurrency(data.comboSubtotal ?? 0)}</strong></div>
                  <div className="flex justify-between text-emerald-700"><span>Giảm giá {data.voucherCode ? `(${data.voucherCode})` : ''}</span><strong>-{formatCurrency(data.discountAmount ?? 0)}</strong></div>
                  <div className="flex justify-between border-t pt-1 font-extrabold text-[#F58020]"><span>Tổng đơn</span><span>{formatCurrency(data.totalAmount ?? 0)}</span></div>
                </div>
                <div className="space-y-1 rounded border border-neutral-200 p-3">
                  <p className="font-bold uppercase text-neutral-500">Giao dịch &amp; Stars</p>
                  {(data.paymentTransactions ?? []).length === 0 ? <p className="text-neutral-400">Chưa có giao dịch SePay.</p> : data.paymentTransactions?.map((tx) => (
                    <p key={tx.id} className="flex justify-between"><span>{tx.status}</span><strong>{formatCurrency(tx.amount)}</strong></p>
                  ))}
                  {(data.starsLedger ?? []).map((sl) => (
                    <p key={sl.id} className="flex justify-between text-[11px]"><span>Stars ({sl.type})</span><strong>{sl.delta > 0 ? `+${sl.delta}` : sl.delta} ★</strong></p>
                  ))}
                </div>
              </div>
            )}

            {isAdmin && !actionMode && (
              <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-3">
                {data.status === 'PENDING' && (
                  <Button size="sm" variant="outline" onClick={() => setActionMode('cancel')}>Hủy đơn này</Button>
                )}
                {data.status === 'PAID' && !data.checkedInAt && (
                  <Button size="sm" onClick={() => setActionMode('refund')}>Ghi nhận hoàn vé</Button>
                )}
              </div>
            )}

            {isAdmin && actionMode && (
              <div className="space-y-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                <p className="font-bold text-amber-900">
                  {actionMode === 'cancel' ? 'Xác nhận hủy đơn chờ thanh toán (nhả ghế ngay)' : 'Cảnh báo: Hoàn vé sẽ hủy QR, nhả ghế và thu hồi điểm Stars đã tích!'}
                </p>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Nhập lý do thao tác (tối thiểu 5 ký tự)..." className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F58020]" />
                {actionMode === 'refund' && (
                  <input type="text" value={refundRef} onChange={(e) => setRefundRef(e.target.value)} placeholder="Mã giao dịch hoàn tiền ngân hàng (tùy chọn)" className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F58020]" />
                )}
                <div className="flex gap-2">
                  <Button size="sm" disabled={reason.trim().length < 5 || cancelMut.isPending || refundMut.isPending} onClick={() => void submitAction()}>
                    {actionMode === 'cancel' ? 'Xác nhận hủy đơn' : 'Xác nhận hoàn vé'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setActionMode(null)}>Đóng</Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
