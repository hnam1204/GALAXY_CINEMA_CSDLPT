import { ApiError, httpClient } from '@/shared/api/httpClient';
import type {
  BookedTicket,
  ChangePasswordPayload,
  LoginPayload,
  MemberStarsSummary,
  MemberUser,
  RedeemStarsResult,
  RegisterPayload,
  StarsLedgerEntry,
  TicketInvoiceDetail,
  UpdateProfilePayload,
} from '../model/auth.types';

export async function fetchCurrentUser(): Promise<MemberUser | null> {
  try {
    return await httpClient<MemberUser>('/api/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function loginRequest(payload: LoginPayload): Promise<MemberUser> {
  return httpClient<MemberUser>('/api/auth/login', { method: 'POST', json: payload });
}

export function registerRequest(payload: RegisterPayload): Promise<MemberUser> {
  return httpClient<MemberUser>('/api/auth/register', { method: 'POST', json: payload });
}

export function logoutRequest(): Promise<{ ok: boolean }> {
  return httpClient<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function forgotPasswordRequest(email: string): Promise<{ message: string }> {
  return httpClient<{ message: string }>('/api/auth/forgot-password', { method: 'POST', json: { email } });
}

export function fetchMemberTickets(): Promise<BookedTicket[]> {
  return httpClient<BookedTicket[]>('/api/member/tickets');
}

export function fetchTicketDetail(bookingCode: string): Promise<TicketInvoiceDetail> {
  return httpClient<TicketInvoiceDetail>(`/api/bookings/${encodeURIComponent(bookingCode)}`);
}

export function fetchStarsHistory(): Promise<StarsLedgerEntry[]> {
  return httpClient<StarsLedgerEntry[]>('/api/member/stars-history');
}

export function fetchMemberStars(): Promise<MemberStarsSummary> {
  return httpClient<MemberStarsSummary>('/api/member/stars');
}

export function redeemStarsRequest(stars: 20 | 40 | 60 | 100): Promise<RedeemStarsResult> {
  return httpClient<RedeemStarsResult>('/api/member/stars/redeem', { method: 'POST', json: { stars } });
}

export function updateProfileRequest(payload: UpdateProfilePayload): Promise<MemberUser> {
  return httpClient<MemberUser>('/api/member/profile', { method: 'PATCH', json: payload });
}

export function changePasswordRequest(payload: ChangePasswordPayload): Promise<{ ok: boolean }> {
  return httpClient<{ ok: boolean }>('/api/member/change-password', { method: 'POST', json: payload });
}
