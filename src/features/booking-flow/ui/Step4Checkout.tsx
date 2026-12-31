import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useCurrentUser } from '@/features/auth';
import { formatBookingStatusVi, mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { openHardStopDialog } from '../model/bookingFeedbackHelpers';
import { useBookingStore } from '../model/bookingStore';
import { useBookingQuoteMutation, useBookingStatusPolling, useCancelBookingMutation } from '../model/useBookingQueries';
import { PaymentMethodPanel } from './PaymentMethodPanel';
import { Step4MemberPanel } from './Step4MemberPanel';
import { Step4VoucherPanel } from './Step4VoucherPanel';

export function Step4Checkout() {
  const navigate = useNavigate();
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const {
    showtimeId, selectedSeats, combos, paymentMethod, setPaymentMethod, voucherCode, voucherDiscount,
    starsDiscount, usedStars, setVoucher, setStarsRedemption, pendingBooking, setPaidQrToken,
    setStep, setPendingBooking, setServerTotalAmount, clearCartForReselect,
  } = useBookingStore();
  const quoteMutation = useBookingQuoteMutation();
  const cancelMutation = useCancelBookingMutation();
  const [promoInput, setPromoInput] = useState(voucherCode);
  const [promoMsg, setPromoMsg] = useState('');
  const cancelInFlightRef = useRef(false);
  const statusQuery = useBookingStatusPolling(pendingBooking?.bookingCode ?? '', Boolean(pendingBooking));
  const comboItems = Object.entries(combos).filter(([, qty]) => qty > 0).map(([comboId, quantity]) => ({ comboId, quantity }));

  useEffect(() => {
    const status = statusQuery.data?.status;
    if (status === 'PAID') { setPaidQrToken(statusQuery.data?.qrToken ?? null); setStep(5); return; }
    if (status && ['EXPIRED', 'CANCELLED', 'REFUNDED'].includes(status)) {
      const viStatus = formatBookingStatusVi(status);
      setPendingBooking(null);
      openHardStopDialog({
        title: `Đơn thanh toán ${viStatus.toLowerCase()}`,
        message: `Đơn hàng đã chuyển sang trạng thái "${viStatus}". Mã VietQR cũ đã được ẩn, vui lòng chọn lại ghế để đặt vé mới.`,
        confirmLabel: 'Chọn lại ghế',
        onConfirm: () => { setStep(2); navigate('/booking', { replace: true }); },
      });
    }
  }, [navigate, setPaidQrToken, setPendingBooking, setStep, statusQuery.data]);

  useEffect(() => {
    if (!pendingBooking || statusQuery.failureCount < 3) return;
    useFeedbackStore.getState().openDialog({
      dedupeKey: 'POLL_NETWORK_LOST',
      priority: 1,
      tone: 'warning',
      title: 'Mất kết nối kiểm tra thanh toán',
      message: `Không thể kiểm tra trạng thái đơn ${pendingBooking.bookingCode} sau nhiều lần thử. Đơn của bạn vẫn được giữ, vui lòng kiểm tra mạng và thử lại.`,
      confirmLabel: 'Thử kết nối lại',
      onConfirm: async () => { await statusQuery.refetch(); },
    });
  }, [pendingBooking, statusQuery]);

  const requestQuote = async (nextVoucher: string, nextStars: number) => {
    setPromoMsg('');
    try {
      const quote = await quoteMutation.mutateAsync({ showtimeId, seats: selectedSeats.map((s) => s.id), combos: comboItems, voucherCode: nextVoucher || undefined, useStars: nextStars || undefined });
      setVoucher(quote.voucherCode || '', quote.voucherDiscount);
      setStarsRedemption(quote.starsUsed, quote.starsDiscount);
      setServerTotalAmount(quote.totalAmount);
      if (nextVoucher) {
        setPromoMsg(`Áp dụng thành công mã ${quote.voucherCode} (-${quote.voucherDiscount.toLocaleString('vi-VN')} đ).`);
        useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã áp dụng mã ${quote.voucherCode}.` });
      }
    } catch (error) {
      setVoucher('', 0);
      setServerTotalAmount(null);
      setPromoMsg(mapApiErrorToFeedback(error).message);
    }
  };

  const cancelPending = async () => {
    if (!pendingBooking || cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    try {
      await cancelMutation.mutateAsync(pendingBooking.bookingCode);
      clearCartForReselect();
      setStep(2);
      navigate('/booking', { replace: true });
      useFeedbackStore.getState().pushToast({ tone: 'info', message: 'Đã hủy đơn chờ thanh toán, bạn có thể chọn lại ghế.' });
    } finally {
      cancelInFlightRef.current = false;
    }
  };

  const requestCancelPending = () => {
    if (!pendingBooking) return;
    useFeedbackStore.getState().openDialog({
      dedupeKey: 'CONFIRM_CANCEL_BOOKING',
      priority: 1,
      tone: 'danger',
      title: 'Xác nhận hủy đơn thanh toán?',
      message: `Ghế đang giữ sẽ được nhả ngay lập tức. Tuyệt đối không hủy nếu bạn đã chuyển khoản thành công cho mã đơn ${pendingBooking.bookingCode}.`,
      confirmLabel: 'Xác nhận hủy',
      cancelLabel: 'Giữ đơn này',
      onConfirm: cancelPending,
    });
  };

  return (
    <div className="space-y-5">
      <Step4MemberPanel user={user} pending={Boolean(pendingBooking)} usedStars={usedStars} openLogin={() => openAuthModal('login')} disabled={quoteMutation.isPending} onApplyStars={(stars) => void requestQuote(voucherCode, stars)} />
      {!pendingBooking && <Step4VoucherPanel value={promoInput} message={promoMsg} discount={voucherDiscount} pending={quoteMutation.isPending} onChange={setPromoInput} onApply={() => void requestQuote(promoInput.trim().toUpperCase(), usedStars)} />}
      <PaymentMethodPanel paymentMethod={paymentMethod} onChange={setPaymentMethod} pendingBooking={pendingBooking} onCancel={requestCancelPending} cancelling={cancelMutation.isPending} />
      {pendingBooking && statusQuery.failureCount > 0 && statusQuery.failureCount < 3 && (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          Đang kết nối lại máy chủ để kiểm tra trạng thái thanh toán...
        </p>
      )}
      <div className="rounded-md border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
        Vé đã thanh toán thành công không thể hủy, đổi hoặc hoàn tiền. Quý khách vui lòng có mặt trước giờ chiếu 30 phút để quét mã QR vào rạp.
      </div>
      <p className="text-xs text-neutral-500">Voucher giảm {voucherDiscount.toLocaleString('vi-VN')} đ, Stars giảm {starsDiscount.toLocaleString('vi-VN')} đ.</p>
    </div>
  );
}
