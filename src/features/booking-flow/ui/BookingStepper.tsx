import { Check } from 'lucide-react';
import type { BookingStep } from '../model/bookingStore';

const STEPS: { id: BookingStep; label: string }[] = [
  { id: 1, label: 'Chọn suất chiếu' },
  { id: 2, label: 'Chọn ghế' },
  { id: 3, label: 'Chọn bắp nước' },
  { id: 4, label: 'Thanh toán' },
  { id: 5, label: 'Nhận vé' },
];

interface BookingStepperProps {
  currentStep: BookingStep;
  canNavigateBack?: boolean;
  onSelectStep?: (step: BookingStep) => void;
}

export function BookingStepper({
  currentStep,
  canNavigateBack = false,
  onSelectStep,
}: BookingStepperProps) {
  const activeStep = STEPS.find((s) => s.id === currentStep) ?? STEPS[0];
  const progressRatio = currentStep / STEPS.length;

  return (
    <nav aria-label="Tiến trình đặt vé" className="border-b border-neutral-200 bg-white font-sans">
      {/* Mobile compact stepper (< md) */}
      <div className="px-4 py-3 md:hidden">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="truncate font-bold text-[#034EA2]">
            0{activeStep.id}. {activeStep.label}
          </span>
          <span className="shrink-0 text-xs font-semibold text-[#767676]">
            Bước {currentStep}/5
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
          <div
            className="h-full w-full origin-left rounded-full bg-[#034EA2] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      </div>

      {/* Desktop 5-step bar (>= md) */}
      <ol className="mx-auto hidden h-[74px] max-w-6xl items-center justify-center px-4 md:flex">
        {STEPS.map((s) => {
          const isActive = s.id === currentStep;
          const isDone = s.id < currentStep;
          const clickable = isDone && canNavigateBack && Boolean(onSelectStep);
          const content = (
            <>
              {isDone && (
                <span
                  data-testid={`step-done-${s.id}`}
                  className="mr-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              <span className="mr-1">0{s.id}.</span>
              <span>{s.label}</span>
            </>
          );

          const baseClass = `flex h-full shrink-0 items-center border-b-2 px-4 text-[15px] transition-colors ${
            isActive
              ? 'border-[#034EA2] font-bold text-[#034EA2]'
              : isDone
                ? 'border-transparent font-semibold text-[#4A4A4A]'
                : 'border-transparent font-medium text-[#767676]'
          }`;

          return (
            <li key={s.id} className="h-full">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onSelectStep?.(s.id)}
                  className={`${baseClass} cursor-pointer hover:text-[#034EA2]`}
                >
                  {content}
                </button>
              ) : (
                <div aria-current={isActive ? 'step' : undefined} className={baseClass}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
