import { useAuthStore } from '@/features/auth';
import { useBookingStore } from '@/features/booking-flow';

// Zustand notifies subscribers synchronously, before the next identity renders.
export function bindBookingSession() {
  return useAuthStore.subscribe((current, previous) => {
    if (current.sessionVersion !== previous.sessionVersion) useBookingStore.getState().reset();
  });
}
