import { ApiError } from '@/shared/api/httpClient';
import { ROUTES } from '@/shared/config/constants';
import { useRef } from 'react';
import type { PendingAuthAction } from '@/shared/types/auth';
import type { PendingBookingResponse } from '../api/bookingApi';
import type { ActivePendingBooking } from './bookingFlowTypes';
import type { BookingStep } from './bookingStore';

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
  const holdInFlightRef = useRef(false);
  const createInFlightRef = useRef(false);
  const cancelInFlightRef = useRef(false);

  const holdSelectedSeats = async () => {
    if (holdInFlightRef.current) return;
    holdInFlightRef.current = true;
    try {
      const held = await options.hold.mutateAsync({
        showtimeId: options.showtimeId,
        seats: options.selectedSeats.map((seat) => seat.id),
        holdToken: options.holdToken || undefined,
      });
      options.setHold(held.holdToken, held.expiresAt);
      options.setStep(3);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ACTIVE_PENDING_BOOKING' && typeof error.details === 'object' && error.details !== null && 'bookingCode' in error.details && 'expiresAt' in error.details) {
        options.setActivePending(error.details as ActivePendingBooking);
      }
      options.setFlowError(error instanceof Error ? error.message : 'Không thể giữ ghế.');
    } finally {
      holdInFlightRef.current = false;
    }
  };

  const handleNext = async () => {
    options.setFlowError(''); options.setHoldMessage('');
    if (options.step === 2) {
      if (!options.currentUser) {
        options.openAuthModal('login', {
          pendingAction: 'HOLD_AND_CONTINUE',
          notice: 'Đăng nhập hoặc đăng ký thành viên G-Star để giữ ghế, tích điểm Stars và lưu vé QR',
        });
        return;
      }
      await holdSelectedSeats();
      return;
    }
    if (options.step === 4) {
      if (createInFlightRef.current) return;
      createInFlightRef.current = true;
      try {
        const combos = Object.entries(options.combos).filter(([, quantity]) => quantity > 0).map(([comboId, quantity]) => ({ comboId, quantity }));
        const created = await options.create.mutateAsync({ showtimeId: options.showtimeId, holdToken: options.holdToken, seats: options.selectedSeats.map((seat) => seat.id), combos, voucherCode: options.voucherCode || undefined, useStars: options.usedStars || undefined, paymentMethod: options.paymentMethod });
        options.setPendingBooking(created);
        options.setServerTotalAmount(created.totalAmount);
        options.navigate(`/booking?code=${encodeURIComponent(created.bookingCode)}`, { replace: true });
      } catch (error) { options.setFlowError(error instanceof Error ? error.message : 'Không thể tạo đơn đặt vé.'); }
      finally { createInFlightRef.current = false; }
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

  const cancelActiveBooking = async (activePending: ActivePendingBooking | null) => {
    if (!activePending) return;
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    try {
      await options.cancel.mutateAsync(activePending.bookingCode);
      options.setActivePending(null); options.setFlowError(''); options.setHoldMessage('Đơn cũ đã được hủy, bạn có thể giữ ghế mới.');
    } catch (error) { options.setFlowError(error instanceof Error ? error.message : 'Không thể hủy đơn cũ.'); }
    finally { cancelInFlightRef.current = false; }
  };

  return { handleNext, handleBack, holdSelectedSeats, cancelActiveBooking };
}
