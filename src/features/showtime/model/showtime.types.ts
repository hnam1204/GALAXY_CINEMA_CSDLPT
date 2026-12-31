export interface Cinema {
  id: string;
  name: string;
  slug: string;
  address: string;
  region?: string;
  lat?: number | null;
  lng?: number | null;
}

export interface CinemaGroup {
  region: string;
  cinemas: Cinema[];
}

export interface Showtime {
  id: string;
  movieSlug: string;
  cinemaId: string;
  date: string;
  time: string;
  format: string;
  showtimeId?: string;
  room?: string;
  basePrice?: number;
  soldSeats?: number;
  isAvailable: boolean;
  isBookable: boolean;
}

export interface ShowtimeQuery {
  movieSlug?: string;
  cinemaId?: string;
  date?: string;
  region?: string;
}

export interface ShowtimeDate {
  id: string;
  label: string;
  sub: string;
}
