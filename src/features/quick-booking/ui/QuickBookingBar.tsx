import { ChevronDown } from 'lucide-react';
import { useQuickBooking } from '../model/useQuickBooking';

export function QuickBookingBar() {
  const qb = useQuickBooking();

  return (
    <section className="relative z-30 mx-auto max-w-6xl px-4 mt-4 lg:-mt-7">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 items-stretch rounded bg-white shadow-[0_15px_35px_-10px_rgba(0,0,0,0.22)] border border-neutral-100 overflow-hidden">
        <div className="lg:col-span-3 relative flex items-center gap-2 border-b sm:border-r border-neutral-200 px-3 py-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f58020] text-[11px] font-bold text-white">
            1
          </span>
          <select
            value={qb.movieSlug}
            onChange={(e) => qb.handleSelectMovie(e.target.value)}
            aria-label="Chọn Phim"
            className="w-full appearance-none bg-transparent pr-5 text-sm font-medium text-[#333333] outline-none"
          >
            <option value="">Chọn Phim</option>
            {qb.movies.map((m) => (
              <option key={m.id} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-400" />
        </div>

        <div className="lg:col-span-3 relative flex items-center gap-2 border-b lg:border-r border-neutral-200 px-3 py-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f58020] text-[11px] font-bold text-white">
            2
          </span>
          <select
            value={qb.cinemaId}
            disabled={!qb.movieSlug}
            onChange={(e) => qb.handleSelectCinema(e.target.value)}
            aria-label="Chọn Rạp"
            className="w-full appearance-none bg-transparent pr-5 text-sm font-medium text-[#333333] outline-none disabled:text-neutral-400"
          >
            <option value="">Chọn Rạp</option>
            {qb.cinemas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-400" />
        </div>

        <div className="lg:col-span-2 relative flex items-center gap-2 border-b sm:border-r lg:border-b-0 border-neutral-200 px-3 py-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f58020] text-[11px] font-bold text-white">
            3
          </span>
          <select
            value={qb.date}
            disabled={!qb.cinemaId}
            onChange={(e) => qb.handleSelectDate(e.target.value)}
            aria-label="Chọn Ngày"
            className="w-full appearance-none bg-transparent pr-5 text-sm font-medium text-[#333333] outline-none disabled:text-neutral-400"
          >
            <option value="">Chọn Ngày</option>
            {qb.dates.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-400" />
        </div>

        <div className="lg:col-span-2 relative flex items-center gap-2 border-b sm:border-b-0 lg:border-r border-neutral-200 px-3 py-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f58020] text-[11px] font-bold text-white">
            4
          </span>
          <select
            value={qb.time}
            disabled={!qb.date}
            onChange={(e) => qb.setTime(e.target.value)}
            aria-label="Chọn Suất"
            className="w-full appearance-none bg-transparent pr-5 text-sm font-medium text-[#333333] outline-none disabled:text-neutral-400"
          >
            <option value="">Chọn Suất</option>
            {qb.times.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-400" />
        </div>

        <button
          type="button"
          disabled={!qb.canSubmit}
          onClick={qb.submit}
          className="sm:col-span-2 lg:col-span-2 bg-[#f58020] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#df6d12] disabled:bg-[#f7a86b] disabled:cursor-not-allowed"
        >
          Mua vé nhanh
        </button>
      </div>
    </section>
  );
}
