import { useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/httpClient';
import { ROUTES } from '@/shared/config/constants';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import type { PendingAuthAction } from '@/shared/types/auth';
import type { PendingBookingResponse } from '../api/bookingApi';
import type { ActivePendingBooking } from './bookingFlowTypes';
import { openActivePendingDialog, openHardStopDialog, openSeatConflictDialog } from './bookingFeedbackHelpers';
import { useBookingStore, type BookingStep } from './bookingStore';

interface ActionOptions {
  step: BookingStep; showtimeId: string; selectedSeats: Array<{ id: string }>; holdToken: string;
  combos: Record<string, number>; voucherCode: string; usedStars: number; paymentMethod: string;
  pendingBooking: { bookingCode: string } | null; currentUser: boolean;
  hold: { mutateAsync: (value: { showtimeId: string; seats: string[]; holdToken?: string }) => Promise<{ holdToken: string; expiresAt: string }> };
  create: { mutateAsync: (value: { showtimeId: string; holdToken: string; seats: string[]; combos: Array<{ comboId: string; quantity: number }>; voucherCode?: string; useStars?: number; paymentMethod: string }) => Promise<PendingBookingResponse> };
  cancel: { mutateAsync: (code: string) => Promise<unknown>; isPending: boolean };
  release: (value: { showtimeId: string; holdToken: string }) => void;
  setHold: (token: string, expiresAt: string | null) => void;
  setStep: (step: BookingStep) => void;
  setPendingBooking: (value: PendingBookingResponse | null) => void;
  setServerTotalAmount: (value: number | null) => void;
  setFlowError: (value: string) => void;
  setHoldMessage: (value: string) => void;
  setActivePending: (value: ActivePendingBooking | null) => void;
  openAuthModal: (tab?: 'login' | 'register' | 'forgot', options?: { pendingAction?: PendingAuthAction; notice?: string }) => void;
  navigate: (url: string, options?: { replace?: boolean }) => void;
}

export function useBookingFlowActions(options: ActionOptions) {
  const queryClient = useQueryClient();
  const holdInFlightRef = useRef(false);
  const createInFlightRef = useRef(false);
  const cancelInFlightRef = useRef(false);

  const cancelActiveBooking = async (activePending: ActivePendingBooking | null) => {
    if (!activePending || cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    try {
      await options.cancel.mutateAsync(activePending.bookingCode);
      options.setActivePending(null); options.setFlowError('');
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã hủy đơn cũ, bạn có thể tiếp tục giữ ghế.' });
    } finally { cancelInFlightRef.current = false; }
  };

  const handleBookingError = (error: unknown) => {
    const mapped = mapApiErrorToFeedback(error);
    if (error instanceof ApiError && error.code === 'ACTIVE_PENDING_BOOKING' && typeof error.details === 'object' && error.details !== null && 'bookingCode' in error.details && 'expiresAt' in error.details) {
      const pending = error.details as ActivePendingBooking;
      options.setActivePending(pending);
      openActivePendingDialog({
        activePending: pending,
        onContinue: () => options.navigate(`/booking?code=${encodeURIComponent(pending.bookingCode)}`, { replace: true }),
        onCancelOld: () => cancelActiveBooking(pending),
      });
      return;
    }
    if (error instanceof ApiError && error.code === 'SEAT_UNAVAILABLE') {
      void queryClient.invalidateQueries({ queryKey: ['showtime-seats'] });
      useBookingStore.getState().clearSelectedSeats();
      openSeatConflictDialog(mapped.message);
      return;
    }
    if (error instanceof ApiError && (error.code === 'SHOWTIME_CLOSED' || error.code === 'MOVIE_NOT_SHOWING' || error.code === 'SEAT_HOLD_EXPIRED')) {
      options.setPendingBooking(null);
      openHardStopDialog({
        title: mapped.title, message: mapped.message,
        confirmLabel: error.code === 'SEAT_HOLD_EXPIRED' ? 'Chọn lại ghế' : 'Chọn suất chiếu khác',
        onConfirm: () => {
          useBookingStore.getState().clearSelectedSeats();
          options.setStep(error.code === 'SEAT_HOLD_EXPIRED' ? 2 : 1);
          options.navigate('/booking', { replace: true });
        },
      });
      return;
    }
    options.setFlowError(mapped.message);
  };

  const holdSelectedSeats = async () => {
    if (holdInFlightRef.current) return;
    holdInFlightRef.current = true;
    try {
      const held = await options.hold.mutateAsync({ showtimeId: options.showtimeId, seats: options.selectedSeats.map((s) => s.id), holdToken: options.holdToken || undefined });
      options.setHold(held.holdToken, held.expiresAt); options.setStep(3);
    } catch (error) { handleBookingError(error); } finally { holdInFlightRef.current = false; }
  };
  const handleNext = async () => {
    options.setFlowError(''); options.setHoldMessage('');
    if (options.step === 2) {
      if (!options.currentUser) { options.openAuthModal('login', { pendingAction: 'HOLD_AND_CONTINUE', notice: 'Đăng nhập hoặc đăng ký thành viên G-Star để giữ ghế, tích điểm Stars và lưu vé QR' }); return; }
      await holdSelectedSeats(); return;
    }
    if (options.step === 4) {
      if (createInFlightRef.current) return;
      createInFlightRef.current = true;
      try {
        const combos = Object.entries(options.combos).filter(([, q]) => q > 0).map(([comboId, quantity]) => ({ comboId, quantity }));
        const created = await options.create.mutateAsync({ showtimeId: options.showtimeId, holdToken: options.holdToken, seats: options.selectedSeats.map((s) => s.id), combos, voucherCode: options.voucherCode || undefined, useStars: options.usedStars || undefined, paymentMethod: options.paymentMethod });
        options.setPendingBooking(created); options.setServerTotalAmount(created.totalAmount);
        options.navigate(`/booking?code=${encodeURIComponent(created.bookingCode)}`, { replace: true });
      } catch (error) { handleBookingError(error); } finally { createInFlightRef.current = false; }
      return;
    }
    if (options.step < 5) options.setStep((options.step + 1) as BookingStep);
  };

  const handleBack = () => {
    options.setFlowError('');
    if (options.step === 4 && options.pendingBooking) { options.setPendingBooking(null); options.navigate('/booking', { replace: true }); return; }
    if (options.step === 3 && options.holdToken) { options.release({ showtimeId: options.showtimeId, holdToken: options.holdToken }); options.setHold('', null); }
    if (options.step > 1) options.setStep((options.step - 1) as BookingStep); else options.navigate(ROUTES.home);
  };

  return { handleNext, handleBack, holdSelectedSeats, cancelActiveBooking };
}
