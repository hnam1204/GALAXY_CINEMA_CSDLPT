import { SafeImage } from '@/shared/ui/SafeImage';
import { useState } from 'react';
import { Check, Copy, CreditCard, Loader2 } from 'lucide-react';
import { useFeedbackStore } from '@/shared/feedback';
import { formatCurrency } from '@/shared/lib/format';
import type { PendingBookingResponse } from '../api/bookingApi';
import type { PaymentMethod } from '../model/booking.types';

const PAYMENT_METHODS: { id: PaymentMethod; label: string; desc: string }[] = [
  {
    id: 'sepay',
    label: 'Chuyển Khoản Ngân Hàng',
    desc: 'Quét mã QR ngân hàng, xác nhận tự động sau vài giây.',
  },
];

interface PaymentMethodPanelProps {
  paymentMethod: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  pendingBooking: PendingBookingResponse | null;
  onCancel?: () => void;
  cancelling?: boolean;
}

export function PaymentMethodPanel({
  paymentMethod,
  onChange,
  pendingBooking,
  onCancel,
  cancelling = false,
}: PaymentMethodPanelProps) {
  const [copied, setCopied] = useState(false);

  const copyContent = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã sao chép nội dung chuyển khoản.' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
      <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]">
        <CreditCard className="h-5 w-5 text-[#f58020]" />
        Phương Thức Thanh Toán
      </h3>

      {!pendingBooking ? (
        <div className="space-y-2.5">
          {PAYMENT_METHODS.map((method) => (
            <label
              key={method.id}
              className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 transition ${
                paymentMethod === method.id
                  ? 'border-[#f58020] bg-orange-50/50'
                  : 'border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === method.id}
                onChange={() => onChange(method.id)}
                className="accent-[#f58020]"
              />
              <div>
                <p className="text-sm font-bold text-[#333333]">{method.label}</p>
                <p className="text-xs text-neutral-500">{method.desc}</p>
              </div>
            </label>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 rounded-lg border border-[#034ea2]/30 bg-blue-50/60 p-5 sm:flex-row">
          <SafeImage
            src={pendingBooking.payment.qrImageUrl}
            alt="VietQR SePay"
            className="h-44 w-44 rounded-md border border-white bg-white p-1.5 shadow-sm"
          />
          <div className="flex-1 space-y-2 text-xs text-neutral-700">
            <p className="text-sm font-extrabold text-[#034ea2]">Quét VietQR để thanh toán</p>
            <p>
              Ngân hàng: <strong>{pendingBooking.payment.bankCode}</strong>
            </p>
            <p>
              Số tài khoản: <strong>{pendingBooking.payment.accountNo}</strong> (
              {pendingBooking.payment.accountName})
            </p>
            <p>
              Số tiền:{' '}
              <strong className="text-sm text-[#f58020]">
                {formatCurrency(pendingBooking.totalAmount)}
              </strong>
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span>Nội dung CK:</span>
              <strong className="rounded bg-white px-2 py-1 text-[#034ea2] border border-blue-200">
                {pendingBooking.payment.transferContent}
              </strong>
              <button
                type="button"
                onClick={() => copyContent(pendingBooking.payment.transferContent)}
                className="inline-flex items-center gap-1 rounded bg-[#034ea2] px-2 py-1 font-semibold text-white hover:bg-[#023b7d]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Đã copy' : 'Copy'}
              </button>
            </div>
            <p className="flex items-center gap-1.5 pt-2 font-semibold text-[#f58020]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang chờ xác nhận chuyển khoản...
            </p>
            {onCancel && (
              <button type="button" onClick={onCancel} disabled={cancelling} className="mt-2 rounded border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 disabled:opacity-50">
                {cancelling ? 'Đang hủy...' : 'Hủy đơn & Chọn lại'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
