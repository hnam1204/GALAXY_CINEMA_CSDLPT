import { httpClient } from '@/shared/api/httpClient';
import type { PaginatedAdminList } from './adminApiTypes';

export interface AdminMovieRecord {
  id: string; slug: string; name: string; age: string; duration: number; startDate: string;
  status: 'showing' | 'comingSoon' | 'ended'; isFeatured: boolean;
  imagePortrait: string; imageLandscape: string; trailer: string; description: string;
  openShowtimesCount: number;
}

export interface AdminCinemaRecord {
  id: string; slug: string; name: string; region: string; address: string;
  lat: number | null; lng: number | null; isActive: boolean;
  roomsCount: number; openShowtimesCount: number;
}

export interface AdminRoomRecord {
  id: string; cinemaId: string; name: string; format: string;
  rowsCount: number; colsCount: number; totalSeats: number;
}

export interface AdminShowtimeRecord {
  id: string; movieId: string; movieName: string; cinemaId: string; cinemaName: string;
  roomId: string; roomName: string; showDate: string; showTime: string; format: string;
  status: 'OPEN' | 'CLOSED' | 'CANCELLED'; soldSeatsCount: number; pendingSeatsCount: number;
  totalSeats: number; basePrice?: number; vipPrice?: number; sweetboxPrice?: number;
}

export interface AdminComboRecord {
  id: string; name: string; description: string; price: number; imageUrl: string; isActive: boolean;
}

export interface OverlapScanResult {
  totalOverlapPairs: number; cleanableCount: number; protectedCount: number;
  samples: { roomName: string; cinemaName: string; keepId: string; keepSlot: string; conflictId: string; conflictSlot: string; canClean: boolean }[];
}

function toQs(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== '') qs.set(k, String(v).trim());
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export function fetchAdminMoviesPaged(params: { page: number; limit?: number; status?: string; isFeatured?: boolean; q?: string }, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminMovieRecord> & { statusCounts: Record<string, number> }>(
    `/api/admin/movies${toQs({ ...params })}`, { signal },
  );
}
export function createAdminMovieReq(payload: Record<string, unknown>) {
  return httpClient<{ id: string; slug: string }>('/api/admin/movies', { method: 'POST', json: payload });
}
export function updateAdminMovieReq(id: string, payload: Record<string, unknown>) {
  return httpClient<{ id: string; updated: true }>(`/api/admin/movies/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
export function fetchAdminCinemas(signal?: AbortSignal) {
  return httpClient<AdminCinemaRecord[]>('/api/admin/cinemas', { signal });
}
export function createAdminCinemaReq(payload: Record<string, unknown>) {
  return httpClient<{ id: string; slug: string }>('/api/admin/cinemas', { method: 'POST', json: payload });
}
export function updateAdminCinemaReq(id: string, payload: Record<string, unknown>) {
  return httpClient<{ id: string; updated: true }>(`/api/admin/cinemas/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
export function fetchAdminCinemaRooms(cinemaId: string, signal?: AbortSignal) {
  return httpClient<AdminRoomRecord[]>(`/api/admin/cinemas/${encodeURIComponent(cinemaId)}/rooms`, { signal });
}
export function createAdminRoomReq(payload: Record<string, unknown>) {
  return httpClient<AdminRoomRecord>('/api/admin/rooms', { method: 'POST', json: payload });
}
export function updateAdminRoomReq(id: string, payload: Record<string, unknown>) {
  return httpClient<{ id: string; updated: true }>(`/api/admin/rooms/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
export function fetchAdminShowtimesPaged(params: { page: number; limit?: number; cinemaId?: string; roomId?: string; movieId?: string; dateFrom?: string; dateTo?: string; status?: string }, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminShowtimeRecord>>(`/api/admin/showtimes${toQs({ ...params })}`, { signal });
}
export function batchCreateShowtimesReq(payload: { movieId: string; cinemaId: string; roomId: string; dates: string[]; times: string[]; format: string; basePrice: number; skipConflicts: boolean }) {
  return httpClient<{ createdCount: number; skippedConflicts: { showDate: string; showTime: string; reason: string }[] }>('/api/admin/showtimes/batch', { method: 'POST', json: payload });
}
export function updateShowtimeStatusReq(id: string, payload: { status: 'OPEN' | 'CLOSED' | 'CANCELLED'; reason?: string }) {
  return httpClient<{ id: string; status: string }>(`/api/admin/showtimes/${encodeURIComponent(id)}/status`, { method: 'PATCH', json: payload });
}
export function scanShowtimeOverlapsReq(params: { cinemaId?: string; dateFrom?: string; dateTo?: string }) {
  return httpClient<OverlapScanResult>(`/api/admin/showtimes/overlaps${toQs({ ...params })}`);
}
export function cleanupShowtimeOverlapsReq(payload: { dryRun: boolean; cinemaId?: string; dateFrom?: string; dateTo?: string }) {
  return httpClient<{ dryRun: boolean; totalOverlapPairs: number; cleanedCount: number; cleanableCount: number; protectedCount: number }>('/api/admin/showtimes/cleanup-overlaps', { method: 'POST', json: payload });
}
export function fetchAdminCombos(signal?: AbortSignal) {
  return httpClient<AdminComboRecord[]>('/api/admin/combos', { signal });
}
export function createAdminComboReq(payload: Record<string, unknown>) {
  return httpClient<AdminComboRecord>('/api/admin/combos', { method: 'POST', json: payload });
}
export function updateAdminComboReq(id: string, payload: Record<string, unknown>) {
  return httpClient<AdminComboRecord>(`/api/admin/combos/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
