import {
  BookingStepper, Step1SelectShowtime, Step2SeatMap, Step3Combos, Step4Checkout, Step5Confirm,
  TicketSummarySidebar,
} from '@/features/booking-flow';
import { useBookingFlowController } from '@/features/booking-flow/model/useBookingFlowController';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function BookingPage() {
  useDocumentMeta('Đặt Vé Trực Tuyến | Galaxy Cinema', 'Chọn suất chiếu, sơ đồ ghế thời gian thực và thanh toán VietQR tự động tại Galaxy Cinema.');
  const flow = useBookingFlowController();
  const nextLabel = flow.step === 4
    ? flow.createPending ? 'Đang tạo QR...' : 'Thanh toán VietQR'
    : flow.holdPending ? 'Đang giữ ghế...' : 'Tiếp tục';
  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-12">
      <BookingStepper currentStep={flow.step} />
      {flow.step >= 3 && flow.step <= 4 && (
        <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded border border-orange-100 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#f58020]">
          <span>Thời gian giữ ghế</span><strong>{flow.holdTimer.formattedTime}</strong>
        </div>
      )}
      {(flow.holdMessage || flow.flowError) && <p className="mx-auto mt-3 max-w-6xl px-4 text-sm font-semibold text-red-600">{flow.flowError || flow.holdMessage}</p>}
      {flow.activePending && (
        <div className="mx-auto mt-3 flex max-w-6xl items-center justify-between gap-3 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>Bạn đang có đơn {flow.activePending.bookingCode} chờ thanh toán đến {flow.activePending.expiresAt}.</span>
          <button type="button" onClick={flow.cancelActiveBooking} disabled={flow.cancelPending} className="shrink-0 rounded bg-amber-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
            {flow.cancelPending ? 'Đang hủy...' : 'Hủy đơn cũ để đặt mới'}
          </button>
        </div>
      )}
      <div className="mx-auto mt-6 flex max-w-6xl flex-col gap-6 px-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          {flow.step === 1 && <Step1SelectShowtime />}{flow.step === 2 && <Step2SeatMap />}
          {flow.step === 3 && <Step3Combos />}{flow.step === 4 && <Step4Checkout />}{flow.step === 5 && <Step5Confirm />}
        </div>
        <div className="w-full shrink-0 lg:w-[400px]">
          <TicketSummarySidebar onNext={flow.actions.handleNext} onBack={flow.actions.handleBack} canProceed={flow.canProceed} nextLabel={nextLabel} />
        </div>
      </div>
    </div>
  );
}
