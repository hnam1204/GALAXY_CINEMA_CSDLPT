import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  batchCreateShowtimesReq,
  cleanupShowtimeOverlapsReq,
  createAdminCinemaReq,
  createAdminComboReq,
  createAdminMovieReq,
  createAdminRoomReq,
  fetchAdminCinemaRooms,
  fetchAdminCinemas,
  fetchAdminCombos,
  fetchAdminMoviesPaged,
  fetchAdminShowtimesPaged,
  scanShowtimeOverlapsReq,
  updateAdminCinemaReq,
  updateAdminComboReq,
  updateAdminMovieReq,
  updateAdminRoomReq,
  updateShowtimeStatusReq,
} from '../api/adminCatalogApi';

export function useAdminMoviesPaged(params: { page: number; status?: string; isFeatured?: boolean; q?: string }) {
  return useQuery({ queryKey: ['admin', 'movies-paged', params], queryFn: ({ signal }) => fetchAdminMoviesPaged(params, signal) });
}
export function useCreateMovieMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminMovieReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['movies'] }), qc.invalidateQueries({ queryKey: ['movie-detail'] })]) });
}
export function useUpdateMovieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminMovieReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['movies'] }), qc.invalidateQueries({ queryKey: ['movie-detail'] })]),
  });
}

export function useAdminCinemasList() {
  return useQuery({ queryKey: ['admin', 'cinemas'], queryFn: ({ signal }) => fetchAdminCinemas(signal) });
}
export function useCreateCinemaMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminCinemaReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['cinemas'] })]) });
}
export function useUpdateCinemaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminCinemaReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['cinemas'] })]),
  });
}
export function useAdminCinemaRoomsList(cinemaId: string) {
  return useQuery({
    queryKey: ['admin', 'cinema-rooms', cinemaId],
    queryFn: ({ signal }) => fetchAdminCinemaRooms(cinemaId, signal),
    enabled: Boolean(cinemaId),
  });
}
export function useCreateRoomMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAdminRoomReq,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin', 'cinema-rooms'] }), qc.invalidateQueries({ queryKey: ['admin', 'cinemas'] })]),
  });
}
export function useUpdateRoomMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminRoomReq(v.id, v.payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'cinema-rooms'] }),
  });
}

export function useAdminShowtimesPaged(params: { page: number; cinemaId?: string; roomId?: string; movieId?: string; dateFrom?: string; dateTo?: string; status?: string }) {
  return useQuery({ queryKey: ['admin', 'showtimes-paged', params], queryFn: ({ signal }) => fetchAdminShowtimesPaged(params, signal) });
}
export function useBatchShowtimesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: batchCreateShowtimesReq,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['showtimes'] }), qc.invalidateQueries({ queryKey: ['showtime-seats'] })]),
  });
}
export function useUpdateShowtimeStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: 'OPEN' | 'CLOSED' | 'CANCELLED'; reason?: string }) => updateShowtimeStatusReq(v.id, { status: v.status, reason: v.reason }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['showtimes'] }), qc.invalidateQueries({ queryKey: ['showtime-seats'] })]),
  });
}
export function useScanOverlapsMutation() {
  return useMutation({ mutationFn: scanShowtimeOverlapsReq });
}
export function useCleanupOverlapsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cleanupShowtimeOverlapsReq,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['showtimes'] }), qc.invalidateQueries({ queryKey: ['showtime-seats'] })]),
  });
}

export function useAdminCombosList(enabled = true) {
  return useQuery({ queryKey: ['admin', 'combos'], queryFn: ({ signal }) => fetchAdminCombos(signal), enabled });
}
export function useCreateComboMutation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createAdminComboReq, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['combos'] })]) });
}
export function useUpdateComboMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) => updateAdminComboReq(v.id, v.payload),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin'] }), qc.invalidateQueries({ queryKey: ['combos'] })]),
  });
}
