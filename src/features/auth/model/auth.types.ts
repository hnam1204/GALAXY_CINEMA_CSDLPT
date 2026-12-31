import type { UserGender } from '@/shared/types/auth';

export type { MemberTier, MemberUser, PendingAuthAction, UserGender } from '@/shared/types/auth';

export interface BookedTicket {
  id: string;
  bookingCode: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  cinemaAddress: string;
  roomName: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  combos: string[];
  totalAmount: number;
  discountAmount: number;
  starsUsed: number;
  voucherCode: string | null;
  checkedInAt: string | null;
  expiresAt: string | null;
  status: string;
  qrToken: string | null;
  createdAt: string;
}

export interface TicketInvoiceDetail {
  bookingCode: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  cinemaAddress: string;
  roomName: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  seatTotal: number;
  combos: string[];
  comboTotal: number;
  discountAmount: number;
  starsUsed: number;
  voucherCode: string | null;
  paymentMethod: string;
  checkedInAt: string | null;
  totalAmount: number;
  status: string;
  qrToken: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface StarsLedgerEntry {
  id: string;
  bookingId: string | null;
  bookingCode: string | null;
  displayRef: string;
  delta: number;
  type: 'EARN' | 'REDEEM' | 'REFUND';
  idempotencyKey: string;
  expiresAt: string | null;
  createdAt: string;
}

export interface RedeemedVoucher {
  code: string;
  discountValue: number;
  minOrder: number;
  expiresAt: string | null;
  isUsed: boolean;
  isExpired: boolean;
}

export interface MemberStarsSummary {
  history: StarsLedgerEntry[];
  redeemedVouchers: RedeemedVoucher[];
}

export interface RedeemStarsResult {
  voucherCode: string;
  discountValue: number;
  starsSpent: number;
  remainingStars: number;
  expiresAt: string;
}

export type AuthModalTab = 'login' | 'register' | 'forgot';
export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload {
  name: string; email: string; phone: string; gender: UserGender;
  birthDate: string; password: string; confirmPassword: string; acceptTerms: true;
}
export interface UpdateProfilePayload {
  name: string; phone: string; gender?: UserGender | null; birthDate?: string | null;
}
export interface ChangePasswordPayload {
  currentPassword: string; newPassword: string; confirmPassword: string;
}
