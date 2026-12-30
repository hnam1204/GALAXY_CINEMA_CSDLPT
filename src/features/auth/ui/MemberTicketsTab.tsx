import { SafeImage } from '@/shared/ui/SafeImage';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/shared/ui/Button';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { formatCurrency } from '@/shared/lib/format';
import { ROUTES } from '@/shared/config/constants';
import { useMemberTickets } from '../model/useAuthQueries';

export function MemberTicketsTab() {
  const { data: tickets = [], isLoading, isError, refetch } = useMemberTickets(true);

  if (isLoading) return <QueryLoadingState />;
  if (isError) {
    return <QueryErrorState message="Không thể tải lịch sử đặt vé." onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-4">
      <SectionHeading title="LỊCH SỬ ĐẶT VÉ" />
      {tickets.length === 0 ? (
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm text-neutral-500">Bạn chưa có giao dịch đặt vé nào.</p>
          <Link to={ROUTES.showing}>
            <Button size="sm">Đặt vé ngay</Button>
          </Link>
        </div>
      ) : (
        tickets.map((ticket) => (
          <div
            key={ticket.id}
            className="flex flex-col items-start justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center"
          >
            <div className="flex gap-3.5">
              <SafeImage
                src={ticket.moviePoster}
                alt={ticket.movieName}
                loading="lazy"
                decoding="async"
                className="h-24 w-16 shrink-0 rounded object-cover"
              />
              <div className="space-y-1 text-xs">
                <p className="text-sm font-bold text-[#333333]">{ticket.movieName}</p>
                <p className="text-neutral-600">
                  {ticket.cinemaName} • {ticket.format}
                </p>
                <p className="text-neutral-600">
                  Suất: <strong>{ticket.time}</strong> ({ticket.date})
                </p>
                <p className="text-neutral-600">
                  Ghế: <strong>{ticket.seats.join(', ')}</strong>
                </p>
                <p className="font-bold text-[#f58020]">
                  {formatCurrency(ticket.totalAmount)} •{' '}
                  <span className="text-[#034ea2]">{ticket.status}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col items-center rounded border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2">
              <QRCodeSVG value={ticket.qrToken || ticket.bookingCode} size={56} level="M" />
              <span className="mt-1 text-[10px] font-bold text-[#034ea2]">
                {ticket.bookingCode}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
