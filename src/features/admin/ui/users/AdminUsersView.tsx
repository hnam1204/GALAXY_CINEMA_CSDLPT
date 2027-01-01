import { useState } from 'react';
import { Search } from 'lucide-react';
import { useAdminUsersList } from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import {
  ADM_INPUT_CLS, ADM_TBODY_CLS, ADM_THEAD_CLS, AdminEmptyState,
  AdminPageHeader, AdminStatusBadge, AdminTableShell, formatNumberVN,
} from '../kit';
import { AdminUserDetailModal } from './AdminUserDetailModal';

interface Props { currentUserId: string; }

export function AdminUsersView({ currentUserId }: Props) {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState<'ALL' | 'MEMBER' | 'STAFF' | 'ADMIN'>('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useAdminUsersList({ page, role, status, q: q.trim() || undefined });
  const c = data?.roleCounts;

  const chips = [
    { key: 'ALL', label: `Tất cả (${formatNumberVN(c?.ALL ?? 0)})`, active: role === 'ALL' && status === 'ALL', onClick: () => { setRole('ALL'); setStatus('ALL'); setPage(1); } },
    { key: 'MEMBER', label: `Thành viên (${formatNumberVN(c?.MEMBER ?? 0)})`, active: role === 'MEMBER', onClick: () => { setRole('MEMBER'); setStatus('ALL'); setPage(1); } },
    { key: 'STAFF', label: `Nhân viên (${formatNumberVN(c?.STAFF ?? 0)})`, active: role === 'STAFF', onClick: () => { setRole('STAFF'); setStatus('ALL'); setPage(1); } },
    { key: 'ADMIN', label: `Quản trị (${formatNumberVN(c?.ADMIN ?? 0)})`, active: role === 'ADMIN', onClick: () => { setRole('ADMIN'); setStatus('ALL'); setPage(1); } },
    { key: 'DISABLED', label: `Đang khóa (${formatNumberVN(c?.DISABLED ?? 0)})`, active: status === 'DISABLED', onClick: () => { setRole('ALL'); setStatus('DISABLED'); setPage(1); } },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Thành Viên & Nhân Sự"
        description="Quản lý tài khoản khách hàng G-Star, phân quyền STAFF/ADMIN & điều chỉnh điểm Stars."
        badge={data ? `${formatNumberVN(data.total)} tài khoản` : undefined}
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="adm-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Tìm Email, SĐT, Họ tên..."
              aria-label="Tìm thành viên"
              className={`${ADM_INPUT_CLS} pl-8`}
            />
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {chips.map((ch) => (
          <button
            key={ch.key}
            type="button"
            onClick={ch.onClick}
            className={`rounded-full px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
              ch.active ? 'bg-[#F58020] text-white' : 'adm-surface border'
            }`}
          >
            {ch.label}
          </button>
        ))}
      </div>

      {!isLoading && (!data || data.items.length === 0) ? (
        <AdminEmptyState message="Không tìm thấy tài khoản nào khớp bộ lọc." />
      ) : (
        <AdminTableShell>
          <table className="w-full text-left text-xs">
            <thead className={ADM_THEAD_CLS}>
              <tr>
                <th className="px-4 py-3">Thành viên</th>
                <th className="px-4 py-3">SĐT</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Hạng &amp; Stars</th>
                <th className="px-4 py-3">Đơn vé</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className={ADM_TBODY_CLS}>
              {isLoading && <tr><td colSpan={7} className="adm-muted px-4 py-6 text-center">Đang tải...</td></tr>}
              {!isLoading && (data?.items ?? []).map((u) => (
                <tr key={u.id} className="adm-row transition-colors">
                  <td className="px-4 py-3"><p className="font-bold">{u.name}</p><p className="adm-muted text-[11px]">{u.email}</p></td>
                  <td className="px-4 py-3 font-mono tabular-nums">{u.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <AdminStatusBadge label={u.role} tone={u.role === 'ADMIN' ? 'blue' : u.role === 'STAFF' ? 'purple' : 'neutral'} dot={false} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <span className="font-semibold">{u.tier}</span> · <span className="font-bold text-[#F58020]">{formatNumberVN(u.starsBalance)} ★</span>
                  </td>
                  <td className="px-4 py-3 font-bold tabular-nums">{formatNumberVN(u.bookingsCount)}</td>
                  <td className="px-4 py-3">
                    <AdminStatusBadge label={u.isActive ? 'Hoạt động' : 'Đã khóa'} tone={u.isActive ? 'emerald' : 'red'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setSelectedId(u.id)} className="rounded-lg border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-[#034EA2]/10">
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableShell>
      )}

      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <AdminUserDetailModal userId={selectedId} currentUserId={currentUserId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
