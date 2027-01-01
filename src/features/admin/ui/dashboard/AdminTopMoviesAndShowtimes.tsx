import { Link } from 'react-router-dom';
import { Clock, Film } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/format';
import { SafeImage } from '@/shared/ui/SafeImage';
import type { AdminTopMovie7d, AdminUpcomingShowtime } from '../../api/adminApiTypes';

export function AdminTopMoviesCard({ movies, isDark }: { movies: AdminTopMovie7d[]; isDark: boolean }) {
  const cardCls = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const barTrack = isDark ? 'bg-slate-800' : 'bg-neutral-100';
  const maxRev = Math.max(...movies.map((m) => m.revenue), 1);

  return (
    <div className={`rounded-lg border p-4 shadow-xs ${cardCls}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold uppercase">
          <Film className="h-4 w-4 text-[#F58020]" /> Top Phim 7 Ngày
        </h2>
        <Link to="/admin/movies" className="text-[11px] font-bold text-[#034EA2] hover:underline">
          Quản lý phim →
        </Link>
      </div>
      {movies.length === 0 ? (
        <p className={`py-8 text-center text-xs ${muted}`}>Chưa có doanh thu phim trong 7 ngày qua.</p>
      ) : (
        <div className="space-y-3">
          {movies.map((movie) => {
            const pct = Math.max(4, Math.round((movie.revenue / maxRev) * 100));
            return (
              <div key={movie.id} className="flex items-center gap-3">
                <SafeImage
                  src={movie.posterUrl}
                  alt={movie.name}
                  kind="poster"
                  className="h-12 w-8 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-bold">{movie.name}</span>
                    <span className="shrink-0 font-extrabold text-[#F58020]">{formatCurrency(movie.revenue)}</span>
                  </div>
                  <div className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${barTrack}`}>
                    <div className="h-full rounded-full bg-[#F58020]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className={`mt-0.5 text-[10px] ${muted}`}>
                    {movie.ticketsSold} vé · {movie.ordersCount} đơn PAID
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

export function AdminUpcomingShowtimesCard({ showtimes, isDark }: { showtimes: AdminUpcomingShowtime[]; isDark: boolean }) {
  const cardCls = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const itemCls = isDark ? 'border-slate-800 bg-slate-950/60' : 'border-neutral-100 bg-neutral-50/70';
  const muted = isDark ? 'text-slate-400' : 'text-neutral-500';
  const barTrack = isDark ? 'bg-slate-800' : 'bg-neutral-200';

  return (
    <div className={`rounded-lg border p-4 shadow-xs ${cardCls}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold uppercase">
          <Clock className="h-4 w-4 text-[#034EA2]" /> Suất Chiếu Hôm Nay
        </h2>
        <Link to="/admin/showtimes" className="text-[11px] font-bold text-[#034EA2] hover:underline">
          Xem toàn bộ lịch →
        </Link>
      </div>
      {showtimes.length === 0 ? (
        <p className={`py-6 text-center text-xs ${muted}`}>Chưa có suất chiếu mở bán trong hôm nay.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {showtimes.map((s) => {
            const pct = s.totalSeats > 0 ? Math.min(100, Math.round((s.soldSeats / s.totalSeats) * 100)) : 0;
            return (
              <div key={s.id} className={`rounded-lg border p-3 text-xs ${itemCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#034EA2] px-2 py-0.5 text-[11px] font-extrabold text-white">{s.showTime}</span>
                  <span className={`truncate text-[10px] font-bold ${muted}`}>{s.format}</span>
                </div>
                <p className="mt-1.5 truncate font-bold">{s.movieName}</p>
                <p className={`truncate text-[11px] ${muted}`}>{s.cinemaName} · {s.roomName}</p>
                <div className="mt-2">
                  <div className="flex justify-between text-[10px] font-semibold">
                    <span className={muted}>Lấp đầy ghế</span>
                    <span>{s.soldSeats}/{s.totalSeats} ({pct}%)</span>
                  </div>
                  <div className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${barTrack}`}>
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
