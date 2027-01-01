import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchAdminShowtimeSeatMap,
  updateAdminRoomSeatMapReq,
  type RoomSeatConfig,
} from '../api/adminCatalogApi';

export function useUpdateRoomSeatMapMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; disabledSeats: string[]; seatConfig: RoomSeatConfig | null }) =>
      updateAdminRoomSeatMapReq(v.id, { disabledSeats: v.disabledSeats, seatConfig: v.seatConfig }),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'cinema-rooms'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'showtime-seat-map'] }),
      qc.invalidateQueries({ queryKey: ['showtime-seats'] }),
    ]),
  });
}

export function useAdminShowtimeSeatMap(showtimeId: string | null) {
  return useQuery({
    queryKey: ['admin', 'showtime-seat-map', showtimeId],
    queryFn: ({ signal }) => fetchAdminShowtimeSeatMap(showtimeId!, signal),
    enabled: Boolean(showtimeId),
  });
}
