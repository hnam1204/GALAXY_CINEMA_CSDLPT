import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { authKeys, useCurrentUser } from '@/features/auth';
import { Button } from '@/shared/ui/Button';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { ROUTES } from '@/shared/config/constants';
import { sortSeatsNatural } from '@/shared/lib/format';
import { useBookingStore } from '../model/bookingStore';
import { useBookingDetail } from '../model/useBookingQueries';

export function Step5Confirm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pendingBooking, paidQrToken, selectedSeats, date, time, reset } = useBookingStore();
  const { data: user } = useCurrentUser();
  const bookingCode = pendingBooking?.bookingCode ?? '';
  const { data: detail, isLoading } = useBookingDetail(bookingCode, Boolean(bookingCode));

  useEffect(() => {
    if (!bookingCode) {
      navigate(ROUTES.booking, { replace: true });
      return;
    }
    queryClient.invalidateQueries({ queryKey: authKeys.me });
    queryClient.invalidateQueries({ queryKey: authKeys.tickets });
    queryClient.invalidateQueries({ queryKey: authKeys.starsHistory });
  }, [bookingCode, navigate, queryClient]);

  if (!bookingCode) return null;
  if (isLoading) return <QueryLoadingState />;

  const qrValue = detail?.qrToken || paidQrToken || bookingCode;
  const seatsLabel = sortSeatsNatural(detail?.seats.length ? detail.seats : selectedSeats.map((s) => s.id)).join(', ');

  return (
    <div className="space-y-5 rounded-md border border-neutral-100 bg-white p-8 text-center shadow-xs">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-[#034EA2]">Nhận vé của bạn</p>
        <h2 className="text-xl font-extrabold text-[#333333]">Thanh Toán &amp; Đặt Vé Thành Công!</h2>
        <p className="text-sm text-neutral-500">
          Mã vé điện tử của bạn là <strong className="text-[#034ea2]">{bookingCode}</strong>
        </p>
      </div>
      <div className="mx-auto flex w-52 flex-col items-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-4">
        <QRCodeSVG value={qrValue} size={156} level="M" />
        <span className="mt-2 text-xs font-semibold text-neutral-600">
          Xuất trình mã QR này tại quầy soát vé
        </span>
      </div>
      <div className="space-y-1 text-xs text-neutral-600">
        {detail && <p className="font-bold text-[#333333]">{detail.movieName} — {detail.cinemaName}</p>}
        {detail?.cinemaAddress && <p>{detail.cinemaAddress}</p>}
        <p>
          Suất chiếu: <strong>{detail?.time || time}</strong> — {detail?.date || date}
        </p>
        <p>Ghế đã đặt: <strong>{seatsLabel}</strong></p>
      </div>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        {user && (
          <Link to={`${ROUTES.member}?tab=tickets`} onClick={reset}>
            <Button variant="outline">Xem lịch sử vé</Button>
          </Link>
        )}
        <Link to={ROUTES.home} onClick={reset}>
          <Button>Về Trang Chủ</Button>
        </Link>
      </div>
    </div>
  );
}
