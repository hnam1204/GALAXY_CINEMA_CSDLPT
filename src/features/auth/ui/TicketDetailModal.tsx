import { CheckCircle2, Copy, MapPin, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatBookingStatusVi, useFeedbackStore } from '@/shared/feedback';
import { formatCurrency, formatDateShort, sortSeatCodes } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { useTicketDetailQuery } from '../model/useAuthQueries';

interface TicketDetailModalProps {
  bookingCode: string | null;
  onClose: () => void;
}

const DETAIL_STATUS_BADGE: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PENDING: 'bg-amber-50 text-amber-700',
  CANCELLED: 'bg-red-50 text-red-600',
  REFUNDED: 'bg-purple-50 text-purple-700',
  EXPIRED: 'bg-neutral-100 text-neutral-600',
};

function formatRoomWithFormat(roomName: string, format: string): string {
  if (!format) return roomName;
  if (roomName.toLowerCase().includes(format.toLowerCase())) return roomName;
  return `${roomName} (${format})`;
}

export function TicketDetailModal({ bookingCode, onClose }: TicketDetailModalProps) {
  const { data, isLoading, isError, refetch } = useTicketDetailQuery(bookingCode);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã sao chép mã vé ${code}.` });
    } catch {
      useFeedbackStore.getState().pushToast({ tone: 'warning', message: 'Không thể sao chép tự động.' });
    }
  };

  return (
    <Modal open={Boolean(bookingCode)} onClose={onClose} title="Chi Tiết Vé & Mã QR" maxWidthClass="max-w-lg">
      <div className="max-h-[85dvh] space-y-4 overflow-y-auto p-5 text-xs text-neutral-700">
        {isLoading ? (
          <div className="space-y-3 py-4">
            <div className="mx-auto h-48 w-48 rounded-lg glx-skeleton" />
            <div className="h-5 w-2/3 rounded glx-skeleton" />
            <div className="h-24 w-full rounded glx-skeleton" />
          </div>
        ) : isError || !data ? (
          <div className="space-y-3 py-6 text-center">
            <p className="text-sm font-semibold text-red-600">Không thể tải chi tiết hóa đơn vé.</p>
            <Button size="sm" onClick={() => void refetch()}>Thử lại</Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-4">
              {data.status === 'PAID' && data.qrToken ? (
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <QRCodeSVG value={data.qrToken} size={200} level="M" />
                </div>
              ) : (
                <div className="flex h-32 w-full items-center justify-center rounded bg-white text-neutral-400">
                  Mã QR chỉ khả dụng khi đơn đã thanh toán
                </div>
              )}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-sm font-extrabold tracking-wide text-[#034EA2]">{data.bookingCode}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode(data.bookingCode)}
                  className="inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50"
                >
                  <Copy className="h-3.5 w-3.5" /> Sao chép mã vé
                </button>
              </div>
              <span className={`rounded px-2.5 py-0.5 font-bold ${DETAIL_STATUS_BADGE[data.status] || 'bg-neutral-100 text-neutral-600'}`}>
                {formatBookingStatusVi(data.status)}
              </span>
            </div>

            <div className="space-y-1.5 rounded-lg border border-neutral-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#333333]">
                <Ticket className="h-4 w-4 text-[#f58020]" /> {data.movieName}
              </p>
              <p className="font-semibold text-[#333333]">{data.cinemaName} · {formatRoomWithFormat(data.roomName, data.format)}</p>
              {data.cinemaAddress && (
                <p className="flex items-start gap-1 text-neutral-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {data.cinemaAddress}
                </p>
              )}
              <p>Suất chiếu: <strong>{data.time} · {formatDateShort(data.date)}</strong></p>
              <p>
                Ghế đã đặt:{' '}
                <strong className="text-[#034EA2]">
                  {data.seats.length > 0
                    ? sortSeatCodes(data.seats).join(', ')
                    : ['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(data.status)
                      ? 'Đã nhả ghế'
                      : '—'}
                </strong>
              </p>
              <p className="flex items-center gap-1">
                Soát vé:{' '}
                {data.checkedInAt ? (
                  <strong className="inline-flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã soát vé lúc {formatDateShort(data.checkedInAt)}
                  </strong>
                ) : (
                  <span className="text-neutral-500">Chưa soát vé</span>
                )}
              </p>
            </div>

            <div className="space-y-1.5 rounded-lg border border-neutral-200 bg-neutral-50/70 p-4">
              <p className="font-bold uppercase text-[#333333]">Chi tiết thanh toán</p>
              <div className="flex justify-between">
                <span>{data.seats.length > 0 ? `Tiền vé ghế (${data.seats.length} ghế)` : 'Tiền vé ghế (đã nhả ghế)'}</span>
                <strong>{formatCurrency(data.seats.length > 0 ? data.seatTotal : Math.max(0, data.totalAmount + data.discountAmount - data.comboTotal))}</strong>
              </div>
              {data.combos.length > 0 && (
                <div className="flex justify-between gap-2">
                  <span>Combo ({data.combos.join(', ')})</span>
                  <strong>{formatCurrency(data.comboTotal)}</strong>
                </div>
              )}
              {data.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Giảm giá {data.voucherCode ? `(${data.voucherCode})` : ''}{data.starsUsed > 0 ? ` + ${data.starsUsed} Stars` : ''}</span>
                  <strong>-{formatCurrency(data.discountAmount)}</strong>
                </div>
              )}
              <div className={`flex justify-between border-t border-neutral-200 pt-2 text-sm font-extrabold ${['CANCELLED', 'EXPIRED'].includes(data.status) ? 'text-neutral-500' : 'text-[#f58020]'}`}>
                <span>
                  {data.status === 'CANCELLED' ? 'Giá trị đơn (đã hủy)' : data.status === 'EXPIRED' ? 'Giá trị đơn (hết hạn)' : 'Tổng thanh toán'}
                </span>
                <span>{formatCurrency(data.totalAmount)}</span>
              </div>
              <p className="pt-1 text-[11px] text-neutral-500">
                Phương thức: Chuyển Khoản Ngân Hàng (VietQR SePay) · Ngày đặt: {formatDateShort(data.createdAt)}
              </p>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
