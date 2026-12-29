import { useEffect, useState } from 'react';
import { Award, TicketPercent } from 'lucide-react';
import { useAuthStore, useCurrentUser } from '@/features/auth';
import { useBookingStore } from '../model/bookingStore';
import { useBookingQuoteMutation, useBookingStatusPolling } from '../model/useBookingQueries';
import { PaymentMethodPanel } from './PaymentMethodPanel';

export function Step4Checkout() {
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user } = useCurrentUser();
  const {
    showtimeId,
    selectedSeats,
    combos,
    paymentMethod,
    setPaymentMethod,
    voucherCode,
    voucherDiscount,
    starsDiscount,
    usedStars,
    setVoucher,
    setStarsRedemption,
    pendingBooking,
    setPaidQrToken,
    setStep,
  } = useBookingStore();

  const quoteMutation = useBookingQuoteMutation();
  const [promoInput, setPromoInput] = useState(voucherCode);
  const [promoMsg, setPromoMsg] = useState('');

  const statusQuery = useBookingStatusPolling(
    pendingBooking?.bookingCode ?? '',
    Boolean(pendingBooking),
  );

  useEffect(() => {
    if (statusQuery.data?.status === 'PAID') {
      setPaidQrToken(statusQuery.data.qrToken);
      setStep(5);
    }
  }, [statusQuery.data, setPaidQrToken, setStep]);

  const comboItems = Object.entries(combos)
    .filter(([, qty]) => qty > 0)
    .map(([comboId, quantity]) => ({ comboId, quantity }));

  const requestServerQuote = async (nextVoucher: string, nextStars: number) => {
    setPromoMsg('');
    try {
      const quote = await quoteMutation.mutateAsync({
        showtimeId,
        seats: selectedSeats.map((s) => s.id),
        combos: comboItems,
        voucherCode: nextVoucher || undefined,
        useStars: nextStars || undefined,
      });
      setVoucher(quote.voucherCode || '', quote.voucherDiscount);
      setStarsRedemption(quote.starsUsed, quote.starsDiscount);
      if (nextVoucher) {
        setPromoMsg(
          `Áp dụng thành công mã ${quote.voucherCode} (-${quote.voucherDiscount.toLocaleString('vi-VN')} đ).`,
        );
      }
    } catch (error) {
      if (nextVoucher) setVoucher('', 0);
      setPromoMsg(error instanceof Error ? error.message : 'Không thể áp dụng ưu đãi.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]">
            <Award className="h-5 w-5 text-[#f58020]" />
            Thông Tin Nhận Vé
          </h3>
          {!user && (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="text-xs font-bold text-[#034ea2] hover:underline"
            >
              Đăng nhập tích điểm Stars
            </button>
          )}
        </div>
        {user ? (
          <div className="space-y-1 text-xs text-neutral-600">
            <p>
              Thành viên: <strong className="text-[#333333]">{user.name}</strong> ({user.email})
            </p>
            {user.stars >= 20 && !pendingBooking && (
              <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold text-[#034ea2]">
                <input
                  type="checkbox"
                  checked={usedStars > 0}
                  disabled={quoteMutation.isPending}
                  onChange={() => requestServerQuote(voucherCode, usedStars > 0 ? 0 : 20)}
                  className="accent-[#f58020]"
                />
                Dùng 20 Stars để giảm 20.000 đ (hiện có {user.stars} Stars)
              </label>
            )}
          </div>
        ) : (
          <p className="text-xs text-neutral-500">
            Đang đặt vé với tư cách <strong>Khách vãng lai</strong>.
          </p>
        )}
      </div>

      {!pendingBooking && (
        <div className="space-y-3 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]">
            <TicketPercent className="h-5 w-5 text-[#f58020]" />
            Mã Khuyến Mãi
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Nhập mã giảm giá"
              className="flex-1 rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
            />
            <button
              type="button"
              disabled={quoteMutation.isPending}
              onClick={() => requestServerQuote(promoInput.trim().toUpperCase(), usedStars)}
              className="rounded bg-[#034ea2] px-4 py-2 text-xs font-bold text-white hover:bg-[#023b7d] disabled:opacity-50"
            >
              {quoteMutation.isPending ? 'Đang kiểm tra...' : 'Áp dụng'}
            </button>
          </div>
          {promoMsg && (
            <p
              className={`text-xs font-medium ${voucherDiscount > 0 ? 'text-emerald-600' : 'text-red-500'}`}
            >
              {promoMsg}
            </p>
          )}
        </div>
      )}

      <PaymentMethodPanel
        paymentMethod={paymentMethod}
        onChange={setPaymentMethod}
        pendingBooking={pendingBooking}
      />
      <p className="text-xs text-neutral-500">
        Voucher giảm {voucherDiscount.toLocaleString('vi-VN')} đ, Stars giảm{' '}
        {starsDiscount.toLocaleString('vi-VN')} đ.
      </p>
    </div>
  );
}
