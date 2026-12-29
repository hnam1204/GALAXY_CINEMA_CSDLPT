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
      <div className="mx-auto flex max-w-6xl items-center justify-center overflow-x-auto no-scrollbar px-4">
        {STEPS.map((s) => {
          const isActive = s.id === currentStep;
          const isDone = s.id < currentStep;
          return (
            <div
              key={s.id}
              className={`shrink-0 border-b-2 px-4 py-3.5 text-xs sm:text-sm font-bold transition-colors ${
                isActive
                  ? 'border-[#034ea2] text-[#034ea2]'
                  : isDone
                    ? 'border-transparent text-[#333333]'
                    : 'border-transparent text-neutral-400'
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
