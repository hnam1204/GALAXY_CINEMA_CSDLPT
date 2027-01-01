import { httpClient } from '@/shared/api/httpClient';
import type { PaginatedAdminList } from './adminApiTypes';

export interface AdminUserItem {
  id: string; email: string; phone: string; name: string; role: 'MEMBER' | 'STAFF' | 'ADMIN';
  isActive: boolean; disabledAt: string | null; disabledReason: string | null; createdAt: string;
  starsBalance: number; annualSpend: number; tier: string; bookingsCount: number;
}
export interface AdminUserDetail extends AdminUserItem {
  gender: string | null; birthDate: string | null; availableStars: number;
  recentBookings: { id: string; bookingCode: string; movieName: string; date: string; time: string; totalAmount: number; status: string }[];
  starsHistory: { id: string; displayRef: string; delta: number; type: string; createdAt: string }[];
  redeemedVouchers: { code: string; discountValue: number; minOrder: number; expiresAt: string | null; isActive: boolean; isUsed: boolean; isExpired: boolean }[];
}
export interface AdminBannerRecord { id: string; title: string; imageUrl: string; linkUrl: string; sortOrder: number; isActive: boolean; }
export interface AdminPromotionRecord { id: string; slug: string; title: string; imageUrl: string; summary: string; content: string; validFrom: string | null; validTo: string | null; isActive: boolean; }
export interface AdminArticleRecord { id: string; slug: string; category: 'reviews' | 'blog'; title: string; thumbnailUrl: string; summary: string; content: string; isActive: boolean; createdAt: string | null; }

function toQs(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== '') qs.set(k, String(v).trim());
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export function fetchAdminUsers(params: { page: number; limit?: number; role?: string; status?: string; q?: string }, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminUserItem> & { roleCounts: Record<string, number> }>(`/api/admin/users${toQs(params)}`, { signal });
}
export function fetchAdminUserDetail(id: string, signal?: AbortSignal) {
  return httpClient<AdminUserDetail>(`/api/admin/users/${encodeURIComponent(id)}`, { signal });
}
export function updateAdminUserStatusReq(id: string, payload: { isActive: boolean; reason?: string }) {
  return httpClient<{ id: string; isActive: boolean }>(`/api/admin/users/${encodeURIComponent(id)}/status`, { method: 'PATCH', json: payload });
}
export function updateAdminUserRoleReq(id: string, payload: { role: 'MEMBER' | 'STAFF' | 'ADMIN'; reason: string }) {
  return httpClient<{ id: string; role: string }>(`/api/admin/users/${encodeURIComponent(id)}/role`, { method: 'PATCH', json: payload });
}
export function adjustAdminUserStarsReq(id: string, payload: { delta: number; reason: string }) {
  return httpClient<{ id: string; delta: number; entryId: string }>(`/api/admin/users/${encodeURIComponent(id)}/stars-adjust`, { method: 'POST', json: payload });
}

export function fetchAdminBanners(signal?: AbortSignal) {
  return httpClient<AdminBannerRecord[]>('/api/admin/cms/banners', { signal });
}
export function createAdminBannerReq(payload: Record<string, unknown>) {
  return httpClient<AdminBannerRecord>('/api/admin/cms/banners', { method: 'POST', json: payload });
}
export function updateAdminBannerReq(id: string, payload: Record<string, unknown>) {
  return httpClient<AdminBannerRecord>(`/api/admin/cms/banners/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
export function deleteAdminBannerReq(id: string) {
  return httpClient<{ id: string; deleted: true }>(`/api/admin/cms/banners/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchAdminPromotions(params: { page: number; limit?: number; isActive?: boolean; q?: string }, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminPromotionRecord>>(`/api/admin/cms/promotions${toQs(params)}`, { signal });
}
export function createAdminPromotionReq(payload: Record<string, unknown>) {
  return httpClient<{ id: string; slug: string }>('/api/admin/cms/promotions', { method: 'POST', json: payload });
}
export function updateAdminPromotionReq(id: string, payload: Record<string, unknown>) {
  return httpClient<{ id: string; updated: true }>(`/api/admin/cms/promotions/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}

export function fetchAdminArticles(params: { page: number; limit?: number; category?: string; isActive?: boolean; q?: string }, signal?: AbortSignal) {
  return httpClient<PaginatedAdminList<AdminArticleRecord>>(`/api/admin/cms/articles${toQs(params)}`, { signal });
}
export function createAdminArticleReq(payload: Record<string, unknown>) {
  return httpClient<{ id: string; slug: string }>('/api/admin/cms/articles', { method: 'POST', json: payload });
}
export function updateAdminArticleReq(id: string, payload: Record<string, unknown>) {
  return httpClient<{ id: string; updated: true }>(`/api/admin/cms/articles/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
}
