import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Copy, Gift } from 'lucide-react';
import { ROUTES } from '@/shared/config/constants';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { formatCurrency, formatDateShort } from '@/shared/lib/format';
import type { MemberUser, RedeemedVoucher } from '../model/auth.types';
import { useRedeemStarsMutation } from '@/features/auth/model/useMemberQueries';

const PACKAGES: (20 | 40 | 60 | 100)[] = [20, 40, 60, 100];

interface StarsRedeemPanelProps {
  user: MemberUser;
  vouchers: RedeemedVoucher[];
}

export function StarsRedeemPanel({ user, vouchers }: StarsRedeemPanelProps) {
  const navigate = useNavigate();
  const redeemMutation = useRedeemStarsMutation();

  const expiryMs = user.starsExpiresAt ? Date.parse(user.starsExpiresAt.replace(' ', 'T') + 'Z') : NaN;
  const expiryYear = user.starsExpiresAt ? user.starsExpiresAt.slice(0, 4) : String(new Date().getFullYear());
  const daysLeft = Number.isFinite(expiryMs) ? Math.max(0, Math.floor((expiryMs - Date.now()) / 86_400_000)) : 999;
  const showExpiryWarning = user.stars > 0 && Number.isFinite(expiryMs) && expiryMs > Date.now() && daysLeft <= 7;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      useFeedbackStore.getState().pushToast({ tone: 'success', message: `Đã sao chép mã ${code}.` });
    } catch {
      useFeedbackStore.getState().pushToast({ tone: 'warning', message: 'Không thể sao chép mã tự động.' });
    }
  };

  const handleRedeem = (stars: 20 | 40 | 60 | 100) => {
    const discount = stars * 1000;
    useFeedbackStore.getState().openDialog({
      dedupeKey: `REDEEM_STARS_${stars}`,
      priority: 1,
      tone: 'warning',
      title: `Đổi ${stars} Stars lấy E-Voucher ${formatCurrency(discount)}?`,
      message: `Hệ thống sẽ trừ ngay ${stars} Stars và cấp 01 mã E-Voucher giảm ${formatCurrency(discount)} (hạn dùng 30 ngày, chỉ áp dụng cho tài khoản của bạn). Điểm đã đổi không thể hoàn lại.`,
      confirmLabel: 'Xác nhận đổi điểm',
      cancelLabel: 'Để sau',
      onConfirm: async () => {
        try {
          const result = await redeemMutation.mutateAsync(stars);
          window.setTimeout(() => {
            useFeedbackStore.getState().openDialog({
              dedupeKey: `REDEEM_OK_${result.voucherCode}`, priority: 2, tone: 'success',
              title: 'Đổi E-Voucher thành công!', confirmLabel: 'Sao chép mã', secondaryLabel: 'Đặt vé ngay', cancelLabel: 'Đóng',
              message: `Mã ưu đãi của bạn là ${result.voucherCode} (giảm ${formatCurrency(result.discountValue)}, còn lại ${result.remainingStars} Stars).`,
              onConfirm: () => copyCode(result.voucherCode), onSecondary: () => { navigate(ROUTES.showing); },
            });
          }, 0);
        } catch (error) {
          const mapped = mapApiErrorToFeedback(error);
          window.setTimeout(() => {
            useFeedbackStore.getState().openDialog({
              dedupeKey: 'REDEEM_ERR',
              priority: 1,
              tone: 'danger',
              title: mapped.title,
              message: mapped.message,
              confirmLabel: 'Đóng',
            });
          }, 0);
        }
      },
    });
  };

  return (
    <div className="space-y-4">
      {showExpiryWarning && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {daysLeft === 0
              ? `Hết hạn hôm nay (31/12/${expiryYear}) — điểm Stars (${user.stars} ★) sẽ hết hiệu lực lúc 23:59. Hãy đổi ngay!`
              : `Còn ${daysLeft} ngày nữa điểm Stars (${user.stars} ★) sẽ hết hạn vào 31/12/${expiryYear}. Hãy đổi ngay!`}
          </span>
        </div>
      )}

      <div className="space-y-2.5">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#333333]">
          <Gift className="h-4 w-4 text-[#f58020]" /> Đổi điểm Stars lấy E-Voucher cá nhân
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PACKAGES.map((pkg) => {
            const enough = user.stars >= pkg;
            return (
              <div key={pkg} className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50/60 p-3.5 text-xs">
                <div>
                  <p className="font-extrabold text-[#034EA2]">E-Voucher {formatCurrency(pkg * 1000)}</p>
                  <p className="text-neutral-500">Quy đổi: <strong className="text-[#f58020]">{pkg} Stars</strong> · Hạn 30 ngày</p>
                </div>
                <button
                  type="button"
                  disabled={!enough || redeemMutation.isPending}
                  onClick={() => handleRedeem(pkg)}
                  className={`shrink-0 rounded px-3 py-1.5 font-bold transition-colors ${
                    enough ? 'bg-[#f58020] text-white hover:bg-[#e06d10]' : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
                  }`}
                >
                  {enough ? 'Đổi ngay' : `Thiếu ${pkg - user.stars} Stars`}
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-neutral-500">
          Bạn cũng có thể trừ trực tiếp 20–100 Stars ngay tại Bước 4 thanh toán khi đặt vé.
        </p>
      </div>

      {vouchers.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-sm font-bold text-[#333333]">Kho E-Voucher đã đổi của bạn ({vouchers.length})</h3>
          <div className="divide-y divide-neutral-100 rounded-lg border border-neutral-200 bg-white text-xs">
            {vouchers.map((v) => {
              const statusLabel = v.isUsed ? 'Đã dùng' : v.isExpired ? 'Hết hạn' : 'Chưa dùng';
              const statusClass = v.isUsed || v.isExpired ? 'bg-neutral-100 text-neutral-500' : 'bg-emerald-50 text-emerald-700';
              return (
                <div key={v.code} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <div>
                    <p className="font-extrabold text-[#034EA2]">{v.code} <span className="font-bold text-[#f58020]">(-{formatCurrency(v.discountValue)})</span></p>
                    <p className="text-[11px] text-neutral-500">Đơn tối thiểu {formatCurrency(v.minOrder)} · HSD: {v.expiresAt ? formatDateShort(v.expiresAt) : '—'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${statusClass}`}>{statusLabel}</span>
                    {!v.isUsed && !v.isExpired && (
                      <button type="button" onClick={() => void copyCode(v.code)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">
                        <Copy className="h-3 w-3" /> Copy mã
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
