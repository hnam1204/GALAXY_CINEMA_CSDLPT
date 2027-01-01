export interface RoomSeatConfig {
  vipRows: string[];
  sweetboxRows: string[];
}

export interface AdminMovieRecord {
  id: string; slug: string; name: string; age: string; duration: number; startDate: string;
  status: 'showing' | 'comingSoon' | 'ended'; isFeatured: boolean; isImax: boolean;
  country: string; directors: string[]; actors: string[]; categories: string[]; producers: string[];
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
  disabledSeats: string[]; seatConfig: RoomSeatConfig | null;
}

export interface AdminShowtimeRecord {
  id: string; movieId: string; movieName: string; movieDuration: number;
  cinemaId: string; cinemaName: string; roomId: string; roomName: string;
  showDate: string; showTime: string; format: string;
  status: 'OPEN' | 'CLOSED' | 'CANCELLED'; soldSeatsCount: number; pendingSeatsCount: number;
  totalSeats: number; basePrice?: number; vipPrice?: number; sweetboxPrice?: number;
}

export interface AdminShowtimeSeatMapResponse {
  showtimeId: string; roomName: string; cinemaName: string; movieName: string;
  showDate: string; showTime: string; format: string; status: string;
  rows: string[]; cols: number[];
  paidSeats: string[]; pendingSeats: string[]; heldSeats: string[];
  disabledSeats: string[]; seatConfig: RoomSeatConfig | null;
}

export type AdminComboCategory = 'COMBO' | 'POPCORN' | 'DRINK' | 'SNACK';

export interface AdminComboRecord {
  id: string; name: string; description: string; price: number; imageUrl: string;
  category: AdminComboCategory; sortOrder: number; isActive: boolean;
}

export interface OverlapScanResult {
  totalOverlapPairs: number; cleanableCount: number; protectedCount: number;
  samples: { roomName: string; cinemaName: string; keepId: string; keepSlot: string; conflictId: string; conflictSlot: string; canClean: boolean }[];
}
