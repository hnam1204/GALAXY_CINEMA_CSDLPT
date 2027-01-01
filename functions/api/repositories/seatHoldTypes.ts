export interface RoomSeatConfig {
  vipRows: string[];
  sweetboxRows: string[];
}

export interface ShowtimeSeatMap {
  showtimeId: string;
  format: string;
  roomName: string;
  rows: string[];
  cols: number[];
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
  soldSeats: string[];
  heldSeats: string[];
  myHeldSeats: string[];
  disabledSeats: string[];
  seatConfig: RoomSeatConfig | null;
}
