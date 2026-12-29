import { QueryEmptyState, QueryErrorState, QueryLoadingState } from '@/shared/ui/QueryState';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { formatDateShort } from '@/shared/lib/format';
import type { MemberUser } from '../model/auth.types';
import { useStarsHistory } from '../model/useAuthQueries';

const TYPE_LABELS: Record<'EARN' | 'REDEEM' | 'REFUND', string> = {
  EARN: 'Tích điểm',
  REDEEM: 'Đổi điểm',
  REFUND: 'Hoàn điểm',
};

export function MemberRewardsTab({ user }: { user: MemberUser }) {
  const { data: history = [], isLoading, isError, refetch } = useStarsHistory(true);

  return (
    <div className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6">
      <SectionHeading title="ĐỔI QUÀ & LỊCH SỬ STARS" />
      <p className="text-sm text-neutral-600">
        Số dư hiện tại: <strong className="text-[#f58020]">{user.stars} Stars</strong> (Hạng{' '}
        <strong className="text-[#034ea2]">{user.tier}</strong>).
      </p>

      <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
        <div className="space-y-1 rounded border border-neutral-200 p-4">
          <p className="font-bold text-[#333333]">Giảm 20.000đ tiền vé</p>
          <p className="text-neutral-500">Yêu cầu 20 Stars, chọn tại bước Thanh toán</p>
        </div>
        <div className="space-y-1 rounded border border-neutral-200 p-4">
          <p className="font-bold text-[#333333]">Mã ưu đãi GALAXY20</p>
          <p className="text-neutral-500">Áp dụng giảm 20.000đ cho hóa đơn hợp lệ</p>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <h3 className="text-sm font-bold text-[#333333]">Lịch sử điểm Stars</h3>
        {isLoading ? (
          <QueryLoadingState />
        ) : isError ? (
          <QueryErrorState
            message="Không thể tải lịch sử điểm Stars."
            onRetry={() => refetch()}
          />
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
                  <th className="px-3 py-2.5 text-right">Điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {history.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-3 py-2.5 text-neutral-600">
                      {formatDateShort(entry.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#333333]">
                      {TYPE_LABELS[entry.type]}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-500">
                      {entry.idempotencyKey.startsWith('welcome:')
                        ? 'Quà chào mừng G-Star'
                        : entry.bookingId || entry.idempotencyKey}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-bold ${
                        entry.delta >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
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
