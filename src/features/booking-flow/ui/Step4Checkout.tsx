import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useCurrentUser } from '@/features/auth';
import { useBookingStore } from '../model/bookingStore';
import { useBookingQuoteMutation, useBookingStatusPolling, useCancelBookingMutation } from '../model/useBookingQueries';
import { PaymentMethodPanel } from './PaymentMethodPanel';
import { Step4MemberPanel } from './Step4MemberPanel';
import { Step4VoucherPanel } from './Step4VoucherPanel';

export function Step4Checkout() {
  const navigate = useNavigate();
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const { showtimeId, selectedSeats, combos, paymentMethod, setPaymentMethod, voucherCode, voucherDiscount, starsDiscount, usedStars, setVoucher, setStarsRedemption, pendingBooking, setPaidQrToken, setStep, setPendingBooking, setServerTotalAmount } = useBookingStore();
  const quoteMutation = useBookingQuoteMutation();
  const cancelMutation = useCancelBookingMutation();
  const [promoInput, setPromoInput] = useState(voucherCode);
  const [promoMsg, setPromoMsg] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const cancelInFlightRef = useRef(false);
  const statusQuery = useBookingStatusPolling(pendingBooking?.bookingCode ?? '', Boolean(pendingBooking));
  const comboItems = Object.entries(combos).filter(([, quantity]) => quantity > 0).map(([comboId, quantity]) => ({ comboId, quantity }));

  useEffect(() => {
    if (statusQuery.data?.status === 'PAID') { setPaidQrToken(statusQuery.data.qrToken); setStep(5); return; }
    if (['EXPIRED', 'CANCELLED', 'REFUNDED'].includes(statusQuery.data?.status || '')) {
      setPendingBooking(null); setStatusMessage(`Đơn đã chuyển sang trạng thái ${statusQuery.data?.status}. Vui lòng đặt vé mới.`); setStep(2); navigate('/booking', { replace: true });
    }
  }, [navigate, setPaidQrToken, setPendingBooking, setStep, statusQuery.data]);

  const requestQuote = async (nextVoucher: string, nextStars: number) => {
    setPromoMsg('');
    try {
      const quote = await quoteMutation.mutateAsync({ showtimeId, seats: selectedSeats.map((seat) => seat.id), combos: comboItems, voucherCode: nextVoucher || undefined, useStars: nextStars || undefined });
      setVoucher(quote.voucherCode || '', quote.voucherDiscount); setStarsRedemption(quote.starsUsed, quote.starsDiscount); setServerTotalAmount(quote.totalAmount);
      if (nextVoucher) setPromoMsg(`Áp dụng thành công mã ${quote.voucherCode} (-${quote.voucherDiscount.toLocaleString('vi-VN')} đ).`);
    } catch (error) { if (nextVoucher) setVoucher('', 0); setPromoMsg(error instanceof Error ? error.message : 'Không thể áp dụng ưu đãi.'); }
  };

  const cancelPending = async () => {
    if (!pendingBooking) return;
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    try { await cancelMutation.mutateAsync(pendingBooking.bookingCode); setPendingBooking(null); setStatusMessage('Đơn đã được hủy. Bạn có thể chọn ghế lại.'); setStep(2); navigate('/booking', { replace: true }); }
    catch (error) { setStatusMessage(error instanceof Error ? error.message : 'Không thể hủy đơn.'); }
    finally { cancelInFlightRef.current = false; }
  };

  return <div className="space-y-5">
    <Step4MemberPanel user={user} pending={Boolean(pendingBooking)} usedStars={usedStars} openLogin={() => openAuthModal('login')} disabled={quoteMutation.isPending} onApplyStars={(stars) => void requestQuote(voucherCode, stars)} />
    {!pendingBooking && <Step4VoucherPanel value={promoInput} message={promoMsg} discount={voucherDiscount} pending={quoteMutation.isPending} onChange={setPromoInput} onApply={() => void requestQuote(promoInput.trim().toUpperCase(), usedStars)} />}
    <PaymentMethodPanel paymentMethod={paymentMethod} onChange={setPaymentMethod} pendingBooking={pendingBooking} onCancel={cancelPending} cancelling={cancelMutation.isPending} />
    <div className="rounded-md border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
      Vé đã thanh toán thành công không thể hủy, đổi hoặc hoàn tiền. Quý khách vui lòng có mặt trước giờ chiếu 30 phút để quét mã QR vào rạp.
    </div>
    {statusMessage && <p className="text-xs font-semibold text-red-600">{statusMessage}</p>}
    <p className="text-xs text-neutral-500">Voucher giảm {voucherDiscount.toLocaleString('vi-VN')} đ, Stars giảm {starsDiscount.toLocaleString('vi-VN')} đ.</p>
  </div>;
}
