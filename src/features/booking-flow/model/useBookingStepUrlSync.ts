import { useEffect, useRef } from 'react';
import type { SetURLSearchParams } from 'react-router-dom';
import { useBookingStore, type BookingStep } from './bookingStore';

export function useBookingStepUrlSync(
  codeParam: string,
  stepQuery: string,
  storeStep: BookingStep,
  selectedSeatsCount: number,
  setParams: SetURLSearchParams,
) {
  const prevStepQueryRef = useRef(stepQuery);
  const prevStoreStepRef = useRef(storeStep);

  useEffect(() => {
    if (codeParam || storeStep >= 5) return;
    const urlNum = Number(stepQuery);
    const validUrlStep = urlNum >= 1 && urlNum <= 4 ? (urlNum as BookingStep) : null;
    const urlChanged = prevStepQueryRef.current !== stepQuery;
    const storeChanged = prevStoreStepRef.current !== storeStep;
    prevStepQueryRef.current = stepQuery;
    prevStoreStepRef.current = storeStep;

    if (urlChanged && !storeChanged && validUrlStep && validUrlStep !== storeStep) {
      const target: BookingStep = validUrlStep >= 3 && selectedSeatsCount === 0 ? 2 : validUrlStep;
      useBookingStore.getState().setStep(target);
      return;
    }
    if (!storeChanged) return;
    const expected = String(storeStep);
    if (stepQuery === expected || (!stepQuery && storeStep === 1)) return;
    const advancing = validUrlStep !== null && storeStep > validUrlStep;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('step', expected);
        return next;
      },
      { replace: !advancing },
    );
  }, [codeParam, stepQuery, storeStep, selectedSeatsCount, setParams]);
}
