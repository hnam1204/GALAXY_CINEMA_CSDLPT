import { ApiError, httpClient, requestEnvelope } from '@/shared/api/httpClient';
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

export async function fetchCurrentUser(signal?: AbortSignal): Promise<MemberUser | null> {
  const session = await httpClient<{ user: MemberUser | null }>('/api/auth/session', { signal });
  return session.user;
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

export async function fetchMemberTickets(page: number, signal: AbortSignal) {
  const limit = 30;
  const { data: items, meta } = await requestEnvelope<BookedTicket[]>(
    `/api/member/tickets?page=${page}&limit=${limit}`, { signal },
  );
  if (!Array.isArray(items) || typeof meta !== 'object' || !meta || !('total' in meta)
    || typeof meta.total !== 'number' || !Number.isSafeInteger(meta.total) || meta.total < 0) {
    throw new ApiError(200, 'Dữ liệu lịch sử vé không hợp lệ.', 'INVALID_RESPONSE');
  }
  return { page, limit, total: meta.total, items };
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
