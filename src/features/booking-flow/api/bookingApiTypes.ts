export interface ShowtimeSeatsResponse {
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
  disabledSeats?: string[];
  seatConfig?: { vipRows: string[]; sweetboxRows: string[] } | null;
}

export interface HoldSeatsResponse {
  holdToken: string;
  expiresAt: string;
  seats: string[];
}

export interface BookingQuotePayload {
  showtimeId: string;
  seats: string[];
  combos: { comboId: string; quantity: number }[];
  voucherCode?: string;
  useStars?: number;
}

export interface BookingQuoteResponse {
  seatTotal: number;
  comboTotal: number;
  subtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  starsUsed: number;
  starsDiscount: number;
  totalAmount: number;
}

export interface PendingBookingResponse {
  bookingCode: string;
  status: string;
  totalAmount: number;
  expiresAt: string;
  payment: {
    bankCode: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
    qrImageUrl: string;
  };
}

export interface BookingStatusResponse {
  bookingCode: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';
  expiresAt: string | null;
  qrToken: string | null;
}

export interface BookingDetailResponse {
  bookingCode: string;
  showtimeId?: string;
  movieSlug?: string;
  cinemaId?: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  cinemaAddress: string;
  date: string;
  time: string;
  format: string;
  seats: string[];
  seatItems?: { id: string; seatType: string; price: number }[];
  combos: string[];
  comboItems?: { comboId: string; name: string; quantity: number; unitPrice: number }[];
  voucherCode?: string | null;
  voucherDiscount?: number;
  starsUsed?: number;
  starsDiscount?: number;
  totalAmount: number;
  status: string;
  qrToken: string | null;
  expiresAt: string | null;
  payment: PendingBookingResponse['payment'] | null;
  createdAt: string;
}
