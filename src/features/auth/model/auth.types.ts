export type MemberTier = 'Star' | 'G-Star' | 'X-Star';
export type UserGender = 'MALE' | 'FEMALE';

export interface MemberUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: UserGender | null;
  birthDate: string | null;
  role: string;
  stars: number;
  tier: MemberTier;
  annualSpend: number;
  earnRate: number;
  nextTierSpend: number | null;
  starsExpiresAt: string;
}

export interface BookedTicket {
  id: string;
  bookingCode: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  combos: string[];
  totalAmount: number;
  status: string;
  qrToken: string | null;
  createdAt: string;
}

export interface StarsLedgerEntry {
  id: string;
  bookingId: string | null;
  delta: number;
  type: 'EARN' | 'REDEEM' | 'REFUND';
  idempotencyKey: string;
  expiresAt: string | null;
  createdAt: string;
}

export type AuthModalTab = 'login' | 'register' | 'forgot';
export type PendingAuthAction = 'HOLD_AND_CONTINUE' | null;

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  gender: UserGender;
  birthDate: string;
  password: string;
  confirmPassword: string;
  acceptTerms: true;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string;
  gender?: UserGender | null;
  birthDate?: string | null;
}
