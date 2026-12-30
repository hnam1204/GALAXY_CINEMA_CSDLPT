export interface BookingQuerySelection {
  showtimeId: string;
  movie: string;
  cinema: string;
  date: string;
  time: string;
  code: string;
  requestedStep: 1 | 2;
}

export interface ActivePendingBooking {
  bookingCode: string;
  expiresAt: string;
}
