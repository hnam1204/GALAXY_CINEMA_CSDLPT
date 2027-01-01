import { Link } from 'react-router-dom';
import { Clock, Film } from 'lucide-react';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminTopMovie7d, AdminUpcomingShowtime } from '../../api/adminApiTypes';
import { formatCurrencyVN, formatNumberVN, formatRoomDisplay } from '../kit';

export function AdminTopMoviesCard({ movies }: { movies: AdminTopMovie7d[] }) {
  const maxRev = Math.max(...movies.map((m) => m.revenue), 1);

  return (
    <div className="adm-surface flex h-full flex-col rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold uppercase">
          <Film className="h-4 w-4 text-[#F58020]" /> Top Phim 7 Ngày
        </h2>
        <Link to="/admin/movies" className="text-[11px] font-bold text-[#034EA2] hover:underline">
          Quản lý phim →
        </Link>
      </div>
      {movies.length === 0 ? (
        <p className="adm-muted py-6 text-center text-xs">Chưa có doanh thu phim trong 7 ngày qua.</p>
      ) : (
        <div className="space-y-3">
          {movies.map((movie, idx) => {
            const pct = Math.max(4, Math.round((movie.revenue / maxRev) * 100));
            return (
              <div key={movie.id} className="flex items-center gap-3">
                <span className="adm-muted w-4 shrink-0 text-center text-[11px] font-extrabold tabular-nums">{idx + 1}</span>
                <SafeImage
                  src={movie.posterUrl}
                  alt={movie.name}
                  kind="poster"
                  className="h-12 w-8 shrink-0 rounded-md object-cover shadow-xs"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-bold">{movie.name}</span>
                    <span className="shrink-0 font-extrabold tabular-nums text-[#F58020]">{formatCurrencyVN(movie.revenue)}</span>
                  </div>
                  <div className="adm-subtle mt-1 h-1.5 w-full overflow-hidden rounded-full">
                    <div className="h-full rounded-full bg-[#F58020]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="adm-muted mt-0.5 text-[10px] tabular-nums">
                    {formatNumberVN(movie.ticketsSold)} vé · {formatNumberVN(movie.ordersCount)} đơn PAID
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminUpcomingShowtimesCard({ showtimes }: { showtimes: AdminUpcomingShowtime[] }) {
  return (
    <div className="adm-surface rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold uppercase">
          <Clock className="h-4 w-4 text-[#034EA2]" /> Suất Chiếu Hôm Nay
        </h2>
        <Link to="/admin/showtimes" className="text-[11px] font-bold text-[#034EA2] hover:underline">
          Xem toàn bộ lịch →
        </Link>
      </div>
      {showtimes.length === 0 ? (
        <p className="adm-muted py-6 text-center text-xs">Chưa có suất chiếu mở bán trong hôm nay.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {showtimes.map((s) => {
            const pct = s.totalSeats > 0 ? Math.min(100, Math.round((s.soldSeats / s.totalSeats) * 100)) : 0;
            const roomInfo = formatRoomDisplay(s.cinemaName, s.roomName, s.format);
            return (
              <div key={s.id} className="adm-subtle rounded-lg border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#034EA2] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-white">{s.showTime}</span>
                  {roomInfo.showFormatPill && (
                    <span className="adm-muted truncate text-[10px] font-bold">{s.format}</span>
                  )}
                </div>
                <p className="mt-1.5 truncate font-bold">{s.movieName}</p>
                <p className="adm-muted truncate text-[11px]">{roomInfo.primary}</p>
                <div className="mt-2">
                  <div className="flex justify-between text-[10px] font-semibold tabular-nums">
                    <span className="adm-muted">Lấp đầy ghế</span>
                    <span>{formatNumberVN(s.soldSeats)} / {formatNumberVN(s.totalSeats)} ({pct}%)</span>
                  </div>
                  <div className="adm-surface mt-1 h-1.5 w-full overflow-hidden rounded-full border">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
