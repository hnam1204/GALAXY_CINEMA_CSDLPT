import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adjustAdminUserStarsReq,
  createAdminArticleReq,
  createAdminBannerReq,
  createAdminPromotionReq,
  deleteAdminBannerReq,
  fetchAdminArticles,
  fetchAdminBanners,
  fetchAdminPromotions,
  fetchAdminUserDetail,
  fetchAdminUsers,
  updateAdminArticleReq,
  updateAdminBannerReq,
  updateAdminPromotionReq,
  updateAdminUserRoleReq,
  updateAdminUserStatusReq,
} from '../api/adminUsersCmsApi';

export function useAdminUsersList(params: { page: number; role?: string; status?: string; q?: string }) {
  return useQuery({ queryKey: ['admin', 'users', params], queryFn: ({ signal }) => fetchAdminUsers(params, signal) });
}
export function useAdminUserDetail(userId: string | null) {
  return useQuery({
    queryKey: ['admin', 'user-detail', userId],
    queryFn: ({ signal }) => fetchAdminUserDetail(userId!, signal),
    enabled: Boolean(userId),
  });
}
export function useUpdateUserStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; isActive: boolean; reason?: string }) => updateAdminUserStatusReq(v.id, { isActive: v.isActive, reason: v.reason }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['member'] })]),
  });
}
export function useUpdateUserRoleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; role: 'MEMBER' | 'STAFF' | 'ADMIN'; reason: string }) => updateAdminUserRoleReq(v.id, { role: v.role, reason: v.reason }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['member'] })]),
  });
}
export function useAdjustUserStarsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; delta: number; reason: string }) => adjustAdminUserStarsReq(v.id, { delta: v.delta, reason: v.reason }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['member'] })]),
  });
}

export function useAdminBannersList() {
  return useQuery({ queryKey: ['admin', 'cms', 'banners'], queryFn: ({ signal }) => fetchAdminBanners(signal) });
}
export function useCreateBannerMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminBannerReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['banners'] })]) });
}
export function useUpdateBannerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminBannerReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['banners'] })]),
  });
}
export function useDeleteBannerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminBannerReq,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['banners'] })]),
  });
}

export function useAdminPromotionsList(params: { page: number; isActive?: boolean; q?: string }) {
  return useQuery({ queryKey: ['admin', 'cms', 'promotions', params], queryFn: ({ signal }) => fetchAdminPromotions(params, signal) });
}
export function useCreatePromotionMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminPromotionReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['promotions'] }), qc.invalidateQueries({ queryKey: ['promotion-detail'] })]) });
}
export function useUpdatePromotionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminPromotionReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['promotions'] }), qc.invalidateQueries({ queryKey: ['promotion-detail'] })]),
  });
}

export function useAdminArticlesList(params: { page: number; category?: string; isActive?: boolean; q?: string }) {
  return useQuery({ queryKey: ['admin', 'cms', 'articles', params], queryFn: ({ signal }) => fetchAdminArticles(params, signal) });
}
export function useCreateArticleMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminArticleReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['articles'] }), qc.invalidateQueries({ queryKey: ['article-detail'] })]) });
}
export function useUpdateArticleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminArticleReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['articles'] }), qc.invalidateQueries({ queryKey: ['article-detail'] })]),
  });
}
