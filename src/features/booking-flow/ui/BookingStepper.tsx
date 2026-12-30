import type { BookingStep } from '../model/bookingStore';

const STEPS: { id: BookingStep; label: string }[] = [
  { id: 1, label: 'Chọn phim / Rạp / Suất' },
  { id: 2, label: 'Chọn ghế' },
  { id: 3, label: 'Chọn thức ăn' },
  { id: 4, label: 'Thanh toán' },
  { id: 5, label: 'Xác nhận' },
];

interface BookingStepperProps {
  currentStep: BookingStep;
}

export function BookingStepper({ currentStep }: BookingStepperProps) {
  return (
    <div className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-[74px] max-w-6xl items-center justify-center overflow-x-auto no-scrollbar px-4">
        {STEPS.map((s) => {
          const isActive = s.id === currentStep;
          const isDone = s.id < currentStep;
          return (
            <div
              key={s.id}
              className={`flex h-full shrink-0 items-center border-b-2 px-4 text-[14px] font-semibold transition-colors sm:text-[16px] ${
                isActive
                  ? 'border-[#034EA2] text-[#034EA2]'
                  : isDone
                    ? 'border-transparent text-[#333333]'
                    : 'border-transparent text-[#D0D0D0]'
              }`}
            >
              <span className="mr-1.5 hidden sm:inline">0{s.id}.</span>
              {s.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
