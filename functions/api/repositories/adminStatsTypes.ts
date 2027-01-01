export interface AdminCatalogSummary {
  showingMoviesCount: number;
  comingSoonMoviesCount: number;
  activeCinemasCount: number;
  totalRoomsCount: number;
  todayShowtimesCount: number;
  activeCombosCount: number;
  activePublicVouchersCount: number;
}

export interface StaffCatalogSummary {
  todayShowtimesCount: number;
  activeCinemasCount: number;
}

export interface AdminTodayOccupancy {
  soldSeats: number;
  totalCapacity: number;
  ratePercent: number;
}

export interface AdminRevenueSplit7d {
  ticketRevenue: number;
  comboRevenue: number;
  comboSharePercent: number;
}

export interface AdminTopMovie7d {
  id: string;
  name: string;
  posterUrl: string;
  ticketsSold: number;
  ordersCount: number;
  revenue: number;
}

export interface AdminUpcomingShowtime {
  id: string;
  movieName: string;
  moviePoster: string;
  cinemaName: string;
  roomName: string;
  showDate: string;
  showTime: string;
  format: string;
  soldSeats: number;
  totalSeats: number;
}
