import { create } from 'zustand';
import { getSweetboxPair } from '@/shared/lib/seatRules';
import type { PendingBookingResponse } from '../api/bookingApi';
import type { ComboOption } from './combo.types';
import type { PaymentMethod, Seat } from './booking.types';

export type BookingStep = 1 | 2 | 3 | 4 | 5;
export type SelectedSeat = Seat;
export type ComboItem = ComboOption;

interface BookingState {
  step: BookingStep;
  showtimeId: string;
  city: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
  format: string;
  selectedSeats: SelectedSeat[];
  holdToken: string;
  holdExpiresAt: string | null;
  combos: Record<string, number>;
  voucherCode: string;
  voucherDiscount: number;
  usedStars: number;
  starsDiscount: number;
  paymentMethod: PaymentMethod;
  pendingBooking: PendingBookingResponse | null;
  serverTotalAmount: number | null;
  paidQrToken: string | null;
  setStep: (step: BookingStep) => void;
  setSelection: (
    payload: Partial<
      Pick<BookingState, 'showtimeId' | 'city' | 'movieSlug' | 'cinemaId' | 'date' | 'time' | 'format'>
    >,
  ) => void;
  toggleSeat: (seat: SelectedSeat) => void;
  clearSelectedSeats: () => void;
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

export const useBookingStore = create<BookingState>((set) => ({
  step: 1,
  showtimeId: '',
  city: '',
  movieSlug: '',
  cinemaId: '',
  date: '',
  time: '',
  format: '',
  selectedSeats: [],
  holdToken: '',
  holdExpiresAt: null,
  combos: {},
  voucherCode: '',
  voucherDiscount: 0,
  usedStars: 0,
  starsDiscount: 0,
  paymentMethod: 'sepay',
  pendingBooking: null,
  serverTotalAmount: null,
  paidQrToken: null,

  setStep: (step) => set({ step }),
  setSelection: (payload) => set((state) => ({ ...state, ...payload })),
  toggleSeat: (seat) =>
    set((state) => {
      const pair = getSweetboxPair(seat.id);
      const targetIds = pair ?? [seat.id];
      const exists = targetIds.every((id) => state.selectedSeats.some((item) => item.id === id));
      if (exists) {
        return { selectedSeats: state.selectedSeats.filter((item) => !targetIds.includes(item.id)) };
      }
      const missingIds = targetIds.filter((id) => !state.selectedSeats.some((item) => item.id === id));
      if (state.selectedSeats.length + missingIds.length > 8) return state;
      const additions = missingIds.map((id) => ({
        ...seat,
        id,
        col: Number(id.slice(1)),
      }));
      return { selectedSeats: [...state.selectedSeats, ...additions] };
    }),
  clearSelectedSeats: () => set({ selectedSeats: [], holdToken: '', holdExpiresAt: null }),
  setHold: (holdToken, holdExpiresAt) => set({ holdToken, holdExpiresAt }),
  setComboQty: (comboId, qty) =>
    set((state) => ({ combos: { ...state.combos, [comboId]: Math.max(0, Math.min(10, qty)) } })),
  setVoucher: (voucherCode, voucherDiscount) => set({ voucherCode, voucherDiscount }),
  setStarsRedemption: (usedStars, starsDiscount) => set({ usedStars, starsDiscount }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setPendingBooking: (pendingBooking) => set({ pendingBooking }),
  setServerTotalAmount: (serverTotalAmount) => set({ serverTotalAmount }),
  setPaidQrToken: (paidQrToken) => set({ paidQrToken }),
  reset: () =>
    set({
      step: 1,
      showtimeId: '',
      selectedSeats: [],
      holdToken: '',
      holdExpiresAt: null,
      combos: {},
      voucherCode: '',
      voucherDiscount: 0,
      usedStars: 0,
      starsDiscount: 0,
      paymentMethod: 'sepay',
      pendingBooking: null,
      serverTotalAmount: null,
      paidQrToken: null,
    }),
}));
