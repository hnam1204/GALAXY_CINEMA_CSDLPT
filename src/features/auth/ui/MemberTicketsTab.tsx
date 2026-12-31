import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ROUTES } from '@/shared/config/constants';
import { formatBookingStatusVi } from '@/shared/feedback';
import { formatCurrency, formatDateShort, formatTicketSeats } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SafeImage } from '@/shared/ui/SafeImage';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { BookedTicket } from '../model/auth.types';
import { useMemberTickets } from '@/features/auth/model/useMemberQueries';
import { TicketDetailModal } from './TicketDetailModal';

type TicketFilter = 'all' | 'upcoming' | 'watched' | 'other';

const STATUS_BADGE: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-red-50 text-red-600 border-red-200',
  REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
  EXPIRED: 'bg-neutral-100 text-neutral-500 border-neutral-200',
};

function isActivePending(ticket: BookedTicket): boolean {
  if (ticket.status !== 'PENDING' || !ticket.expiresAt) return false;
  return ticket.expiresAt > new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function isUpcomingShow(ticket: BookedTicket): boolean {
  const showMs = Date.parse(`${ticket.date}T${ticket.time}:00+07:00`);
  return ticket.status === 'PAID' && !ticket.checkedInAt && Number.isFinite(showMs) && showMs >= Date.now();
}

export function MemberTicketsTab() {
  const { data, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useMemberTickets();
  const tickets = data?.pages.flatMap((page) => page.items) ?? [];
  const [filter, setFilter] = useState<TicketFilter>('all');
  const [detailCode, setDetailCode] = useState<string | null>(null);

  if (isLoading) return <QueryLoadingState />;
  if (isError) return <QueryErrorState message="Không thể tải lịch sử đặt vé." onRetry={() => refetch()} />;

  const filtered = tickets.filter((ticket) => {
    if (filter === 'upcoming') return isUpcomingShow(ticket);
    if (filter === 'watched') return ticket.status === 'PAID' && !isUpcomingShow(ticket);
    if (filter === 'other') return ticket.status !== 'PAID';
    return true;
  });

  const filters: { id: TicketFilter; label: string }[] = [
    { id: 'all', label: `Tất cả (${data?.pages[0].total ?? tickets.length})` },
    { id: 'upcoming', label: 'Sắp chiếu' },
    { id: 'watched', label: 'Đã xem' },
    { id: 'other', label: 'Chờ thanh toán / Khác' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="LỊCH SỬ ĐẶT VÉ" />
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-3 py-1 transition-colors ${
                filter === item.id ? 'bg-[#034EA2] text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm text-neutral-500">{hasNextPage ? 'Chưa có vé phù hợp trong những đơn đã tải.' : 'Không có giao dịch vé nào trong mục này.'}</p>
          {!hasNextPage && <Link to={ROUTES.showing}><Button size="sm">Đặt vé ngay</Button></Link>}
        </div>
      ) : (
        filtered.map((ticket) => (
          <div
            key={ticket.id}
            className="flex flex-col items-start justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center"
          >
            <div className="flex gap-3.5">
              <SafeImage src={ticket.moviePoster} alt={ticket.movieName} loading="lazy" decoding="async" className="h-24 w-16 shrink-0 rounded object-cover" />
              <div className="space-y-1 text-xs">
                <p className="text-sm font-bold text-[#333333]">{ticket.movieName}</p>
                <p className="text-neutral-600">{ticket.cinemaName} · {ticket.format}</p>
                {ticket.cinemaAddress && <p className="text-neutral-500">{ticket.cinemaAddress}</p>}
                <p className="text-neutral-600">Suất: <strong>{ticket.time}</strong> ({formatDateShort(ticket.date)})</p>
                <p className="text-neutral-600">
                  Ghế:{' '}
                  <strong>
                    {formatTicketSeats(ticket.seats, ticket.status)}
                  </strong>
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className={`font-bold ${['CANCELLED', 'EXPIRED'].includes(ticket.status) ? 'text-neutral-500' : 'text-[#f58020]'}`}>
                    {ticket.status === 'CANCELLED' ? 'Giá trị đơn (đã hủy): ' : ticket.status === 'EXPIRED' ? 'Giá trị đơn (hết hạn): ' : ''}
                    {formatCurrency(ticket.totalAmount)}
                  </span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${STATUS_BADGE[ticket.status] || 'bg-neutral-100 text-neutral-600'}`}>
                    {formatBookingStatusVi(ticket.status)}
                  </span>
                  {ticket.checkedInAt && (
                    <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#034EA2]">Đã soát vé</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => setDetailCode(ticket.bookingCode)}
                    className="inline-flex items-center gap-1 rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50"
                  >
                    <QrCode className="h-3.5 w-3.5" /> Xem chi tiết &amp; Mã QR
                  </button>
                  {isActivePending(ticket) && (
                    <Link to={`${ROUTES.booking}?code=${encodeURIComponent(ticket.bookingCode)}`} className="rounded bg-[#f58020] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#e06d10]">
                      Tiếp tục thanh toán
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDetailCode(ticket.bookingCode)}
              aria-label={`Mở mã QR vé ${ticket.bookingCode}`}
              className="flex flex-col items-center rounded border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 transition-colors hover:border-[#034EA2]"
            >
              {ticket.status === 'PAID' && ticket.qrToken && <QRCodeSVG value={ticket.qrToken} size={56} level="M" />}
              <span className="mt-1 text-[10px] font-bold text-[#034ea2]">{ticket.bookingCode}</span>
            </button>
          </div>
        ))
      )}

      {hasNextPage && <Button size="sm" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
        {isFetchingNextPage ? 'Đang tải…' : `Xem thêm vé (${tickets.length}/${data?.pages[0].total})`}
      </Button>}
      <TicketDetailModal bookingCode={detailCode} onClose={() => setDetailCode(null)} />
    </div>
  );
}
