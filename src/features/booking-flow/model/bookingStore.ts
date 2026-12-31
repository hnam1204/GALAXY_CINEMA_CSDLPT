import { create } from 'zustand';
import { getSweetboxPair } from '@/shared/lib/seatRules';
import type { BookingDetailResponse, PendingBookingResponse } from '../api/bookingApi';
import type { ComboOption } from './combo.types';
import type { PaymentMethod, Seat } from './booking.types';
import { clearShowtimeHold, saveShowtimeHold } from './holdStorage';

export type BookingStep = 1 | 2 | 3 | 4 | 5;
export type SelectedSeat = Seat;
export type ComboItem = ComboOption;

interface BookingState {
  step: BookingStep; showtimeId: string; city: string; movieSlug: string;
  cinemaId: string; date: string; time: string; format: string;
  selectedSeats: SelectedSeat[]; holdToken: string; holdExpiresAt: string | null;
  combos: Record<string, number>; voucherCode: string; voucherDiscount: number;
  usedStars: number; starsDiscount: number; paymentMethod: PaymentMethod;
  pendingBooking: PendingBookingResponse | null; serverTotalAmount: number | null;
  paidQrToken: string | null;
  setStep: (step: BookingStep) => void;
  setSelection: (payload: Partial<Pick<BookingState, 'showtimeId' | 'city' | 'movieSlug' | 'cinemaId' | 'date' | 'time' | 'format'>>) => void;
  toggleSeat: (seat: SelectedSeat) => void;
  clearSelectedSeats: () => void;
  clearCartForReselect: () => void;
  hydrateFromDetail: (detail: BookingDetailResponse) => void;
  setHold: (holdToken: string, holdExpiresAt: string | null) => void;
  setComboQty: (comboId: string, qty: number) => void;
  setVoucher: (code: string, discount: number) => void;
  setStarsRedemption: (stars: number, discount: number) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPendingBooking: (booking: PendingBookingResponse | null) => void;
  setServerTotalAmount: (amount: number | null) => void;
  setPaidQrToken: (token: string | null) => void;
  reset: () => void;
}

const EMPTY_CART = {
  selectedSeats: [] as SelectedSeat[], holdToken: '', holdExpiresAt: null as string | null,
  combos: {} as Record<string, number>, voucherCode: '', voucherDiscount: 0,
  usedStars: 0, starsDiscount: 0, pendingBooking: null as PendingBookingResponse | null,
  serverTotalAmount: null as number | null,
};

export const useBookingStore = create<BookingState>((set) => ({
  step: 1, showtimeId: '', city: '', movieSlug: '', cinemaId: '', date: '', time: '', format: '',
  paymentMethod: 'sepay', paidQrToken: null, ...EMPTY_CART,

  setStep: (step) => set({ step }),
  setSelection: (payload) => set((state) => ({ ...state, ...payload })),
  toggleSeat: (seat) =>
    set((state) => {
      const pair = getSweetboxPair(seat.id);
      const targetIds = pair ?? [seat.id];
      const exists = targetIds.every((id) => state.selectedSeats.some((item) => item.id === id));
      if (exists) {
        const nextSeats = state.selectedSeats.filter((item) => !targetIds.includes(item.id));
        return { selectedSeats: nextSeats, serverTotalAmount: nextSeats.length === 0 ? null : state.serverTotalAmount };
      }
      const missingIds = targetIds.filter((id) => !state.selectedSeats.some((item) => item.id === id));
      if (state.selectedSeats.length + missingIds.length > 8) return state;
      const additions = missingIds.map((id) => ({ ...seat, id, col: Number(id.slice(1)) }));
      return { selectedSeats: [...state.selectedSeats, ...additions], serverTotalAmount: null };
    }),
  clearSelectedSeats: () =>
    set((state) => {
      clearShowtimeHold(state.showtimeId);
      return { selectedSeats: [], holdToken: '', holdExpiresAt: null, serverTotalAmount: null };
    }),
  clearCartForReselect: () =>
    set((state) => {
      clearShowtimeHold(state.showtimeId);
      return { ...EMPTY_CART };
    }),
  hydrateFromDetail: (detail) => {
    const seats: SelectedSeat[] = (detail.seatItems ?? detail.seats.map((id) => ({ id, seatType: 'standard', price: 0 }))).map((s) => ({
      id: s.id, row: s.id.charAt(0), col: Number(s.id.slice(1)) || 1,
      type: s.seatType === 'couple' ? 'couple' : s.seatType === 'vip' ? 'vip' : 'standard',
      price: s.price,
    }));
    const combos: Record<string, number> = {};
    for (const c of detail.comboItems ?? []) combos[c.comboId] = c.quantity;
    set({
      selectedSeats: seats, combos,
      voucherCode: detail.voucherCode || '', voucherDiscount: detail.voucherDiscount ?? 0,
      usedStars: detail.starsUsed ?? 0, starsDiscount: detail.starsDiscount ?? 0,
      serverTotalAmount: detail.totalAmount,
    });
  },
  setHold: (holdToken, holdExpiresAt) =>
    set((state) => {
      if (state.showtimeId && holdToken && holdExpiresAt) {
        saveShowtimeHold(state.showtimeId, holdToken, holdExpiresAt);
      } else if (state.showtimeId) {
        clearShowtimeHold(state.showtimeId);
      }
      return { holdToken, holdExpiresAt };
    }),
  setComboQty: (comboId, qty) => set((state) => ({ combos: { ...state.combos, [comboId]: Math.max(0, Math.min(10, qty)) }, serverTotalAmount: null })),
  setVoucher: (voucherCode, voucherDiscount) => set({ voucherCode, voucherDiscount }),
  setStarsRedemption: (usedStars, starsDiscount) => set({ usedStars, starsDiscount }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setPendingBooking: (pendingBooking) => set({ pendingBooking }),
  setServerTotalAmount: (serverTotalAmount) => set({ serverTotalAmount }),
  setPaidQrToken: (paidQrToken) => set({ paidQrToken }),
  reset: () =>
    set((state) => {
      clearShowtimeHold(state.showtimeId);
      return { step: 1, showtimeId: '', paymentMethod: 'sepay', paidQrToken: null, ...EMPTY_CART };
    }),
}));
