import { useEffect } from 'react';
import {
  BookingStepper, FarCinemaNotice, Step1SelectShowtime, Step2SeatMap, Step3Combos, Step4Checkout,
  Step5Confirm, TicketSummarySidebar, useBookingFlowController,
} from '@/features/booking-flow';
import { useCinemaGroups } from '@/features/showtime';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { useLocationStore } from '@/shared/model/useLocationStore';
import { QueryErrorState } from '@/shared/ui/QueryState';

export default function BookingPage() {
  useDocumentMeta('Đặt Vé Trực Tuyến | CINEMAVERSE', 'Chọn suất chiếu, sơ đồ ghế thời gian thực và thanh toán VietQR tự động tại CINEMAVERSE.');
  const flow = useBookingFlowController();
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const initEdgeLocation = useLocationStore((s) => s.initEdgeLocation);

  useEffect(() => {
    void initEdgeLocation();
  }, [initEdgeLocation]);

  if (flow.retryRestore) {
    return <QueryErrorState onRetry={flow.retryRestore} message="Chưa thể kiểm tra đơn. Nếu đã chuyển khoản, vui lòng không thanh toán lại và liên hệ rạp để đối soát." />;
  }

  const activeCinema = cinemaGroups
    .flatMap((group) => group.cinemas)
    .find((item) => item.id === flow.cinemaId);

  const nextLabel = flow.step === 4
    ? flow.createPending ? 'Đang tạo QR...' : 'Thanh toán VietQR'
    : flow.holdPending ? 'Đang giữ ghế...' : 'Tiếp tục';

  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-12">
      <h1 className="sr-only">Đặt Vé Trực Tuyến</h1>
      <BookingStepper
        currentStep={flow.step}
        canNavigateBack={flow.step < 5 && !flow.pendingBooking}
        onSelectStep={flow.setStep}
      />
      {flow.step >= 2 && flow.step <= 4 && Boolean(flow.holdExpiresAt || flow.pendingBooking?.expiresAt) && (
        <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded border border-orange-100 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#f58020]">
          <span>Thời gian giữ ghế</span><strong>{flow.holdTimer.formattedTime}</strong>
        </div>
      )}
      {(flow.step === 1 || flow.step === 2 || flow.step === 4) && <FarCinemaNotice cinema={activeCinema} />}
      {(flow.holdMessage || flow.flowError) && <p className="mx-auto mt-3 max-w-6xl px-4 text-sm font-semibold text-red-600">{flow.flowError || flow.holdMessage}</p>}
      <div className="mx-auto mt-6 flex max-w-6xl flex-col gap-6 px-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {flow.step === 1 && <Step1SelectShowtime />}{flow.step === 2 && <Step2SeatMap />}
          {flow.step === 3 && <Step3Combos />}{flow.step === 4 && <Step4Checkout expired={flow.holdTimer.isExpired} />}{flow.step === 5 && <Step5Confirm />}
        </div>
        <div className="w-full shrink-0 lg:w-[400px]">
          <TicketSummarySidebar onNext={flow.actions.handleNext} onBack={flow.actions.handleBack} canProceed={flow.canProceed} nextLabel={nextLabel} />
        </div>
      </div>
    </div>
  );
}
