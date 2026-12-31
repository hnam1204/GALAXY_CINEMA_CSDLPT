import { SafeImage } from '@/shared/ui/SafeImage';
import { useMoviesByTab } from '@/features/movie-catalog';
import { useCinemaGroups } from '@/features/showtime';
import { AgeBadge } from '@/shared/ui/AgeBadge';
import { formatCurrency, formatDateShort, sortSeatCodes } from '@/shared/lib/format';
import { useBookingStore } from '../model/bookingStore';
import { useCombos } from '../model/useCombos';

interface TicketSummarySidebarProps {
  onNext: () => void;
  onBack: () => void;
  canProceed: boolean;
  nextLabel?: string;
}

export function TicketSummarySidebar({
  onNext,
  onBack,
  canProceed,
  nextLabel = 'Tiếp tục',
}: TicketSummarySidebarProps) {
  const {
    step,
    movieSlug,
    cinemaId,
    date,
    time,
    format,
    selectedSeats,
    combos,
    voucherDiscount,
    starsDiscount,
    pendingBooking,
    serverTotalAmount,
  } = useBookingStore();
  const { data: movies = [] } = useMoviesByTab('showing');
  const { data: cinemaGroups = [] } = useCinemaGroups();
  const { data: comboCatalog = [] } = useCombos();
  const movie = movies.find((item) => item.slug === movieSlug) || movies[0];
  const cinema = cinemaGroups
    .flatMap((group) => group.cinemas)
    .find((item) => item.id === cinemaId);
  const seatTotal = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const comboList = comboCatalog
    .filter((combo) => (combos[combo.id] || 0) > 0)
    .map((combo) => ({ ...combo, qty: combos[combo.id] || 0 }));
  const comboTotal = comboList.reduce((sum, combo) => sum + combo.price * combo.qty, 0);
  const grandTotal =
    selectedSeats.length === 0 && !pendingBooking
      ? 0
      : (serverTotalAmount ?? Math.max(0, seatTotal + comboTotal - voucherDiscount - starsDiscount));

  return (
    <aside className="overflow-hidden rounded-lg bg-white shadow-md">
      <div className="h-[6px] w-full bg-[#F58020]" aria-hidden="true" />
      <div className="space-y-4 p-4">
      {movie ? (
        <div className="flex gap-3.5">
          <SafeImage
            src={movie.imagePortrait}
            alt={movie.name}
            loading="lazy"
            decoding="async"
            className="h-28 w-20 shrink-0 rounded object-cover bg-neutral-100"
          />
          <div className="space-y-1.5">
            <h3 className="line-clamp-2 text-sm font-bold text-[#333333]">{movie.name}</h3>
            <div className="flex items-center gap-2 text-xs text-neutral-600">
              <span>{format || 'Chưa chọn định dạng'}</span>
              <AgeBadge age={movie.age} />
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-neutral-500">Chưa chọn phim.</p>
      )}
      <div className="space-y-1.5 border-t border-dashed border-[#999999] pt-3 text-xs">
        <p className="font-bold text-[#333333]">{cinema?.name || 'Chưa chọn rạp'}</p>
        {cinema?.address && <p className="text-neutral-500">{cinema.address}</p>}
        <p className="text-neutral-600">
          Suất: <strong className="text-[#333333]">{time || '--:--'}</strong> -{' '}
          {date ? formatDateShort(date) : 'Chưa chọn ngày'}
        </p>
      </div>
      {selectedSeats.length > 0 && (
        <div className="flex justify-between gap-2 border-t border-dashed border-[#999999] pt-3 text-xs">
          <div>
            <p className="font-semibold text-[#333333]">{selectedSeats.length}x Ghế</p>
            <p className="text-neutral-500">{sortSeatCodes(selectedSeats.map((seat) => seat.id)).join(', ')}</p>
          </div>
          <span className="shrink-0 font-bold text-[#333333]">{formatCurrency(seatTotal)}</span>
        </div>
      )}
      {comboList.length > 0 && (
        <div className="space-y-1.5 border-t border-dashed border-[#999999] pt-3 text-xs">
          {comboList.map((combo) => (
            <div key={combo.id} className="flex justify-between gap-2">
              <span>
                {combo.qty}x {combo.name}{' '}
              </span>
              <span className="shrink-0 font-bold">{formatCurrency(combo.price * combo.qty)}</span>
            </div>
          ))}
        </div>
      )}
      {(voucherDiscount > 0 || starsDiscount > 0) && (
        <div className="space-y-1 border-t border-dashed border-[#999999] pt-3 text-xs font-semibold text-emerald-600">
          {voucherDiscount > 0 && (
            <div className="flex justify-between">
              <span>Voucher {formatCurrency(voucherDiscount)}{' '}</span>
              <span>-{formatCurrency(voucherDiscount)}</span>
            </div>
          )}
          {starsDiscount > 0 && (
            <div className="flex justify-between">
              <span>Stars {formatCurrency(starsDiscount)}</span>
              <span>-{formatCurrency(starsDiscount)}</span>
            </div>
          )}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-dashed border-[#999999] pt-3">
        <span className="text-sm font-bold text-[#333333]">Tổng cộng</span>
        <span className="text-lg font-extrabold text-[#F58020]">{formatCurrency(grandTotal)}</span>
      </div>
      {step < 5 && (
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="w-1/2 rounded py-2.5 text-sm font-semibold text-[#F58020] hover:bg-orange-50"
          >
            Quay lại
          </button>
          <button
            type="button"
            disabled={!canProceed}
            onClick={onNext}
            className="w-1/2 rounded bg-[#F58020] py-2.5 text-sm font-bold text-white hover:bg-[#df6d12] disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            {nextLabel}
          </button>
        </div>
      )}
      </div>
    </aside>
  );
}
