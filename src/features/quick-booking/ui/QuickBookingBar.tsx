import { ChevronDown } from 'lucide-react';
import { useQuickBooking } from '../model/useQuickBooking';

export function QuickBookingBar() {
  const qb = useQuickBooking();

  return (
    <section
      data-testid="quick-booking-bar"
      className="relative z-30 mx-auto hidden max-w-[1152px] -mt-7 px-4 min-[1200px]:block"
    >
      <div className="grid h-[56px] grid-cols-11 items-stretch overflow-hidden rounded-[4px] border border-neutral-100 bg-white shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]">
        <div className="relative col-span-3 flex items-center gap-2 border-r border-neutral-200 px-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F58020] text-[11px] font-bold text-white">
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

        <div className="relative col-span-2 flex items-center gap-2 border-r border-neutral-200 px-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F58020] text-[11px] font-bold text-white">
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
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-neutral-400" />
        </div>

        <div className="relative col-span-2 flex items-center gap-2 border-r border-neutral-200 px-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F58020] text-[11px] font-bold text-white">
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

        <div className="relative col-span-2 flex items-center gap-2 border-r border-neutral-200 px-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F58020] text-[11px] font-bold text-white">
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
          className="col-span-2 h-full bg-[#F58020] px-4 text-sm font-bold text-white transition hover:bg-[#df6d12] disabled:cursor-not-allowed disabled:bg-[#f7a86b]"
        >
          Mua vé nhanh
        </button>
      </div>
    </section>
  );
}
