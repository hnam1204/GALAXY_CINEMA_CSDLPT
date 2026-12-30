import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore, useCurrentUser } from '@/features/auth';
import { useShowtimes } from '@/features/showtime';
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

export function useBookingFlowController() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [flowError, setFlowError] = useState('');
  const [holdMessage, setHoldMessage] = useState('');
  const [activePending, setActivePending] = useState<ActivePendingBooking | null>(null);

  const store = useBookingStore();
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
  const cinemaParam = params.get('cinema') || '';
  const dateParam = params.get('date') || '';
  const timeParam = params.get('time') || '';
  const codeParam = params.get('code') || '';
  const requestedStep: 1 | 2 = params.get('step') === '2' ? 2 : 1;

  const fallback = useShowtimes({
    movieSlug: !showtimeIdParam && movieParam ? movieParam : undefined,
    cinemaId: !showtimeIdParam && cinemaParam ? cinemaParam : undefined,
    date: !showtimeIdParam && dateParam ? dateParam : undefined,
  });
  const fallbackMatch = showtimeIdParam ? undefined : fallback.data?.find((item) => item.time === timeParam && item.cinemaId === cinemaParam);
  const restored = useBookingDetail(codeParam, Boolean(codeParam));

  const holdTimer = useBookingFlowSync({
    showtimeIdParam, movieParam, cinemaParam, dateParam, timeParam, requestedStep,
    fallbackShowtimeId: fallbackMatch?.id || '', fallbackLoading: fallback.isLoading,
    restored: restored.data, navigate, release: releaseMutation.mutate, setFlowError, setHoldMessage,
  });

  const actions = useBookingFlowActions({
    step: store.step, showtimeId: store.showtimeId, selectedSeats: store.selectedSeats, holdToken: store.holdToken,
    combos: store.combos, voucherCode: store.voucherCode, usedStars: store.usedStars, paymentMethod: store.paymentMethod,
    pendingBooking: store.pendingBooking, currentUser: Boolean(user.data),
    hold: holdMutation, create: createMutation, cancel: cancelMutation, release: releaseMutation.mutate,
    setHold: store.setHold, setStep: store.setStep, setPendingBooking: store.setPendingBooking,
    setServerTotalAmount: store.setServerTotalAmount, setFlowError, setHoldMessage, setActivePending, openAuthModal, navigate,
  });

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
