import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore, useCurrentUser } from '@/features/auth';
import { useCinemaGroups, useShowtimes } from '@/features/showtime';
import { ApiError } from '@/shared/api/httpClient';
import {
  useBookingDetail,
  useCancelBookingMutation,
  useCreateBookingMutation,
  useHoldSeatsMutation,
  useReleaseSeatsMutation,
} from './useBookingQueries';
import { useBookingStore } from './bookingStore';
import { useBookingFlowActions } from './useBookingFlowActions';
import type { ActivePendingBooking } from './bookingFlowTypes';
import { useBookingFlowSync } from './useBookingFlowSync';
import { useBookingStepUrlSync } from './useBookingStepUrlSync';

export function useBookingFlowController() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [flowError, setFlowError] = useState('');
  const [holdMessage, setHoldMessage] = useState('');
  const [activePending, setActivePending] = useState<ActivePendingBooking | null>(null);

  const store = useBookingStore();
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const holdMutation = useHoldSeatsMutation();
  const releaseMutation = useReleaseSeatsMutation();
  const createMutation = useCreateBookingMutation();
  const cancelMutation = useCancelBookingMutation();
  const user = useCurrentUser();
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const pendingAction = useAuthStore((state) => state.pendingAction);
  const clearPendingAction = useAuthStore((state) => state.clearPendingAction);

  const showtimeIdParam = params.get('showtimeId') || '';
  const movieParam = params.get('movie') || '';
  const rawCinemaParam = params.get('cinema') || '';
  const matchedCinema = cinemaGroups
    .flatMap((g) => g.cinemas)
    .find((c) => c.slug === rawCinemaParam || c.id === rawCinemaParam);
  const cinemaParam = matchedCinema?.id || rawCinemaParam;
  const dateParam = params.get('date') || '';
  const timeParam = params.get('time') || '';
  const codeParam = params.get('code') || '';
  const stepQuery = params.get('step') || '';
  const requestedStep: 1 | 2 = stepQuery === '2' ? 2 : 1;

  const fallback = useShowtimes({
    movieSlug: !showtimeIdParam && movieParam ? movieParam : undefined,
    cinemaId: !showtimeIdParam && cinemaParam ? cinemaParam : undefined,
    date: !showtimeIdParam && dateParam ? dateParam : undefined,
  });
  const fallbackMatch = showtimeIdParam ? undefined : fallback.data?.find((item) => item.time === timeParam && item.cinemaId === cinemaParam);
  const restored = useBookingDetail(codeParam, Boolean(codeParam));
  const recoverable = !!restored.error && (!(restored.error instanceof ApiError) ||
    restored.error.status === 0 || restored.error.status === 429 || restored.error.status >= 500);

  const holdTimer = useBookingFlowSync({
    showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep,
    fallbackShowtimeId: fallbackMatch?.id || '', fallbackFormat: fallbackMatch?.format || '',
    fallbackLoading: fallback.isLoading, codeParam, restored: restored.isError ? undefined : restored.data,
    restoredError: recoverable ? null : restored.error,
    navigate, release: releaseMutation.mutate, setFlowError,
  });

  const actions = useBookingFlowActions({
    step: store.step, showtimeId: store.showtimeId, selectedSeats: store.selectedSeats, holdToken: store.holdToken,
    combos: store.combos, voucherCode: store.voucherCode, usedStars: store.usedStars, paymentMethod: store.paymentMethod,
    pendingBooking: store.pendingBooking, currentUser: Boolean(user.data),
    hold: holdMutation, create: createMutation, cancel: cancelMutation, release: releaseMutation.mutate,
    setHold: store.setHold, setStep: store.setStep, setPendingBooking: store.setPendingBooking,
    setServerTotalAmount: store.setServerTotalAmount, setFlowError, setHoldMessage, setActivePending, openAuthModal, navigate,
  });

  useBookingStepUrlSync(codeParam, stepQuery, store.step, store.selectedSeats.length, setParams);

  useEffect(() => {
    if (!user.data || pendingAction !== 'HOLD_AND_CONTINUE') return;
    clearPendingAction();
    if (store.step === 2 && store.showtimeId && store.selectedSeats.length > 0) {
      void actions.holdSelectedSeats();
    }
  }, [user.data, pendingAction, clearPendingAction, store.step, store.showtimeId, store.selectedSeats.length]);

  const canProceed =
    store.step === 1
      ? Boolean(store.showtimeId && store.movieSlug && store.cinemaId && store.date && store.time && store.format)
      : store.step === 2
        ? store.selectedSeats.length > 0 && !holdMutation.isPending
        : store.step === 4
          ? Boolean(store.paymentMethod) && !store.pendingBooking && !createMutation.isPending
          : true;

  return {
    ...store,
    holdTimer,
    retryRestore: recoverable && !store.pendingBooking ? restored.refetch : undefined,
    flowError,
    holdMessage,
    activePending,
    canProceed,
    actions,
    holdPending: holdMutation.isPending,
    createPending: createMutation.isPending,
    cancelPending: cancelMutation.isPending,
    cancelActiveBooking: () => actions.cancelActiveBooking(activePending),
  };
}
