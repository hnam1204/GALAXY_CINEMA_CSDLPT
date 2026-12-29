import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookingStepper,
  Step1SelectShowtime,
  Step2SeatMap,
  Step3Combos,
  Step4Checkout,
  Step5Confirm,
  TicketSummarySidebar,
  useBookingStore,
  useCreateBookingMutation,
  useHoldSeatsMutation,
  useReleaseSeatsMutation,
  useSeatHoldTimer,
} from '@/features/booking-flow';
import { ROUTES } from '@/shared/config/constants';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function BookingPage() {
  useDocumentMeta(
    'Đặt Vé Trực Tuyến | Galaxy Cinema',
    'Chọn suất chiếu, sơ đồ ghế thời gian thực và thanh toán VietQR tự động tại Galaxy Cinema.',
  );
  const [params] = useSearchParams();
  const queryString = params.toString();
  const navigate = useNavigate();
  const [flowError, setFlowError] = useState('');
  const [holdMessage, setHoldMessage] = useState('');

  const {
    step,
    setStep,
    setSelection,
    showtimeId,
    selectedSeats,
    holdToken,
    holdExpiresAt,
    setHold,
    combos,
    voucherCode,
    usedStars,
    movieSlug,
    cinemaId,
    date,
    time,
    format,
    paymentMethod,
    pendingBooking,
    setPendingBooking,
    clearSelectedSeats,
  } = useBookingStore();

  const holdMutation = useHoldSeatsMutation();
  const releaseMutation = useReleaseSeatsMutation();
  const createBookingMutation = useCreateBookingMutation();

  const querySelection = useMemo(() => {
    const search = new URLSearchParams(queryString);
    return {
      showtimeId: search.get('showtimeId') || '',
      movie: search.get('movie') || '',
      cinema: search.get('cinema') || '',
      date: search.get('date') || '',
      time: search.get('time') || '',
      requestedStep: search.get('step') === '2' ? 2 : 1,
    };
  }, [queryString]);

  const handleHoldExpired = useCallback(() => {
    if (showtimeId && holdToken) releaseMutation.mutate({ showtimeId, holdToken });
    clearSelectedSeats();
    setPendingBooking(null);
    setHoldMessage('Thời gian giữ ghế đã hết. Vui lòng chọn ghế lại.');
    setStep(2);
  }, [clearSelectedSeats, holdToken, releaseMutation, setPendingBooking, setStep, showtimeId]);

  const holdTimer = useSeatHoldTimer({
    enabled: step >= 3 && step <= 4 && Boolean(holdExpiresAt || pendingBooking?.expiresAt),
    expiresAt: pendingBooking?.expiresAt ?? holdExpiresAt,
    onExpire: handleHoldExpired,
  });

  useEffect(() => {
    if (!querySelection.showtimeId || !querySelection.movie) return;
    setSelection({
      showtimeId: querySelection.showtimeId,
      movieSlug: querySelection.movie,
      cinemaId: querySelection.cinema,
      date: querySelection.date,
      time: querySelection.time,
      format: '2D Phụ Đề',
    });
    if (querySelection.requestedStep === 2) setStep(2);
  }, [querySelection, setSelection, setStep]);

  const canProceed =
    step === 1
      ? Boolean(showtimeId && movieSlug && cinemaId && date && time && format)
      : step === 2
        ? selectedSeats.length > 0 && !holdMutation.isPending
        : step === 4
          ? Boolean(paymentMethod) && !pendingBooking && !createBookingMutation.isPending
          : true;

  const handleNext = async () => {
    setFlowError('');
    setHoldMessage('');
    if (step === 2) {
      try {
        const held = await holdMutation.mutateAsync({
          showtimeId,
          seats: selectedSeats.map((s) => s.id),
          holdToken: holdToken || undefined,
        });
        setHold(held.holdToken, held.expiresAt);
        setStep(3);
      } catch (error) {
        setFlowError(error instanceof Error ? error.message : 'Không thể giữ ghế.');
      }
      return;
    }
    if (step === 4) {
      try {
        const comboItems = Object.entries(combos)
          .filter(([, qty]) => qty > 0)
          .map(([comboId, quantity]) => ({ comboId, quantity }));
        const created = await createBookingMutation.mutateAsync({
          showtimeId,
          holdToken,
          seats: selectedSeats.map((s) => s.id),
          combos: comboItems,
          voucherCode: voucherCode || undefined,
          useStars: usedStars || undefined,
          paymentMethod,
        });
        setPendingBooking(created);
      } catch (error) {
        setFlowError(error instanceof Error ? error.message : 'Không thể tạo đơn đặt vé.');
      }
      return;
    }
    if (step < 5) setStep((step + 1) as 1 | 2 | 3 | 4 | 5);
  };

  const handleBack = () => {
    setFlowError('');
    if (step === 4 && pendingBooking) {
      setPendingBooking(null);
      return;
    }
    if (step > 1) setStep((step - 1) as 1 | 2 | 3 | 4 | 5);
    else navigate(ROUTES.home);
  };

  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-12">
      <BookingStepper currentStep={step} />
      {step >= 3 && step <= 4 && (
        <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded border border-orange-100 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#f58020]">
          <span>Thời gian giữ ghế</span>
          <strong>{holdTimer.formattedTime}</strong>
        </div>
      )}
      {(holdMessage || flowError) && (
        <p className="mx-auto mt-3 max-w-6xl px-4 text-sm font-semibold text-red-600">
          {flowError || holdMessage}
        </p>
      )}
      <div className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {step === 1 && <Step1SelectShowtime />}
          {step === 2 && <Step2SeatMap />}
          {step === 3 && <Step3Combos />}
          {step === 4 && <Step4Checkout />}
          {step === 5 && <Step5Confirm />}
        </div>
        <div className="lg:col-span-4">
          <TicketSummarySidebar
            onNext={handleNext}
            onBack={handleBack}
            canProceed={canProceed}
            nextLabel={
              step === 4
                ? createBookingMutation.isPending
                  ? 'Đang tạo QR...'
                  : 'Thanh toán VietQR'
                : holdMutation.isPending
                  ? 'Đang giữ ghế...'
                  : 'Tiếp tục'
            }
          />
        </div>
      </div>
    </div>
  );
}
