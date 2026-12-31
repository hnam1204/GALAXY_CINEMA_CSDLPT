import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { formatCurrency, formatDateShort } from '@/shared/lib/format';
import type { MemberUser } from '../model/auth.types';
import { useMemberStars } from '@/features/auth/model/useMemberQueries';
import { StarsRedeemPanel } from './StarsRedeemPanel';

const TYPE_LABELS: Record<'EARN' | 'REDEEM' | 'REFUND', string> = {
  EARN: 'Tích điểm',
  REDEEM: 'Đổi điểm',
  REFUND: 'Hoàn điểm',
};

function formatVnExpiry(isoUtc: string | null | undefined): string {
  if (!isoUtc) return '—';
  return `31/12/${isoUtc.slice(0, 4)}`;
}

export function MemberRewardsTab({ user }: { user: MemberUser }) {
  const { data, isLoading, isError, refetch } = useMemberStars(true);
  const history = data?.history ?? [];
  const redeemedVouchers = data?.redeemedVouchers ?? [];
  const totalProgressPct = Math.min(100, Math.round((user.annualSpend / 4_000_000) * 100));
  const remainingSpend = user.nextTierSpend ? Math.max(0, user.nextTierSpend - user.annualSpend) : 0;
  const nextTierLabel =
    user.tier === 'Star' ? 'G-Star (2.000.000 đ)' : user.tier === 'G-Star' ? 'X-Star (4.000.000 đ)' : 'Hạng cao nhất X-Star';

  return (
    <div className="space-y-6 rounded-lg border border-neutral-200 bg-white p-6">
      <SectionHeading title="ĐỔI QUÀ & LỊCH SỬ STARS" />
      <div className="grid grid-cols-1 gap-4 rounded-md border border-blue-100 bg-blue-50/50 p-4 text-xs sm:grid-cols-3">
        <div>
          <p className="text-neutral-500">Hạng thành viên</p>
          <p className="mt-1 text-base font-extrabold text-[#034ea2]">{user.tier}</p>
          <p className="text-neutral-600">Tỷ lệ tích điểm: <strong>{Math.round(user.earnRate * 100)}%</strong></p>
        </div>
        <div>
          <p className="text-neutral-500">Số dư Stars khả dụng</p>
          <p className="mt-1 text-base font-extrabold text-[#f58020]">{user.stars} Stars</p>
          <p className="text-neutral-600">Hạn dùng: <strong>{formatVnExpiry(user.starsExpiresAt)}</strong></p>
        </div>
        <div>
          <p className="text-neutral-500">Chi tiêu năm hiện tại</p>
          <p className="mt-1 text-base font-extrabold text-[#333333]">{formatCurrency(user.annualSpend)}</p>
          <p className="text-neutral-600">
            {user.nextTierSpend ? (
              <>Còn thiếu <strong>{formatCurrency(remainingSpend)}</strong> lên <strong>{nextTierLabel}</strong></>
            ) : (
              <strong>{nextTierLabel}</strong>
            )}
          </p>
        </div>
        <div className="sm:col-span-3 space-y-1.5">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div className="h-full rounded-full bg-[#f58020] transition-[width]" style={{ width: `${totalProgressPct}%` }} />
            <span className="absolute left-1/2 top-0 h-full w-0.5 bg-white/90" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-3 text-[11px] text-neutral-600">
            <span className="text-left font-semibold">Star (0 đ · 3%)</span>
            <span className="text-center font-semibold text-[#034ea2]">G-Star (2.000.000 đ · 5%)</span>
            <span className="text-right font-semibold text-[#f58020]">X-Star (4.000.000 đ · 7%)</span>
          </div>
        </div>
      </div>

      <StarsRedeemPanel user={user} vouchers={redeemedVouchers} />

      <div className="space-y-3 pt-1">
        <h3 className="text-sm font-bold text-[#333333]">Lịch sử điểm Stars</h3>
        {isLoading ? (
          <QueryLoadingState />
        ) : isError ? (
          <QueryErrorState message="Không thể tải lịch sử điểm Stars." onRetry={() => refetch()} />
        ) : history.length === 0 ? (
          <QueryEmptyState message="Chưa có giao dịch điểm Stars nào." />
        ) : (
          <div className="overflow-x-auto rounded border border-neutral-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Ngày</th>
                  <th className="px-3 py-2.5">Loại</th>
                  <th className="px-3 py-2.5">Mã tham chiếu</th>
                  <th className="px-3 py-2.5">Hạn dùng</th>
                  <th className="px-3 py-2.5 text-right">Điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {history.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-3 py-2.5 text-neutral-600">{formatDateShort(entry.createdAt)}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#333333]">{TYPE_LABELS[entry.type]}</td>
                    <td className="px-3 py-2.5 text-neutral-600">{entry.displayRef}</td>
                    <td className="px-3 py-2.5 text-neutral-500">{formatVnExpiry(entry.expiresAt)}</td>
                    <td className={`px-3 py-2.5 text-right font-bold ${entry.delta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {entry.delta >= 0 ? `+${entry.delta}` : entry.delta} ★
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
