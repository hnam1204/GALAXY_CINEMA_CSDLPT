import { useCinemaGroups } from '@/features/showtime';
import { useAdminMovies, useAdminVouchers } from '../model/useAdminQueries';
import { AdminShowtimeForm } from './AdminShowtimeForm';
import { AdminVoucherPanel } from './AdminVoucherPanel';

export function AdminCatalogTab() {
  const { data: movies = [] } = useAdminMovies(true);
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: vouchers = [] } = useAdminVouchers(true);
  const cinemas = cinemaGroups.flatMap((group) => group.cinemas);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <AdminShowtimeForm movies={movies} cinemas={cinemas} />
      <AdminVoucherPanel vouchers={vouchers} />
    </div>
  );
}
