export type MemberTier = 'G-Star' | 'VIP' | 'X-Star';

export interface MemberUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  stars: number;
  tier: MemberTier;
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
  createdAt: string;
}

export type AuthModalTab = 'login' | 'register' | 'forgot';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string;
}
