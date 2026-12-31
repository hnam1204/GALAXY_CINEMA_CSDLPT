import { useState } from 'react';
import { Search } from 'lucide-react';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useAdminUsersList } from '../../model/useAdminUsersCmsQueries';
import { AdminPaginationBar } from '../AdminPaginationBar';
import { AdminUserDetailModal } from './AdminUserDetailModal';

interface Props {
  currentUserId: string;
}

export function AdminUsersView({ currentUserId }: Props) {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState<'ALL' | 'MEMBER' | 'STAFF' | 'ADMIN'>('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useAdminUsersList({ page, role, status, q: q.trim() || undefined });
  const c = data?.roleCounts;

  const chips = [
    { key: 'ALL', label: `Tất cả (${c?.ALL ?? 0})`, active: role === 'ALL' && status === 'ALL', onClick: () => { setRole('ALL'); setStatus('ALL'); setPage(1); } },
    { key: 'MEMBER', label: `Thành viên (${c?.MEMBER ?? 0})`, active: role === 'MEMBER', onClick: () => { setRole('MEMBER'); setStatus('ALL'); setPage(1); } },
    { key: 'STAFF', label: `Nhân viên (${c?.STAFF ?? 0})`, active: role === 'STAFF', onClick: () => { setRole('STAFF'); setStatus('ALL'); setPage(1); } },
    { key: 'ADMIN', label: `Quản trị (${c?.ADMIN ?? 0})`, active: role === 'ADMIN', onClick: () => { setRole('ADMIN'); setStatus('ALL'); setPage(1); } },
    { key: 'DISABLED', label: `Đang khóa (${c?.DISABLED ?? 0})`, active: status === 'DISABLED', onClick: () => { setRole('ALL'); setStatus('DISABLED'); setPage(1); } },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="THÀNH VIÊN & NHÂN SỰ" as="h1" />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Tìm Email, SĐT, Họ tên..."
            className="w-full rounded border border-neutral-300 bg-white py-2 pl-8 pr-3 text-xs text-[#333333]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {chips.map((ch) => (
          <button
            key={ch.key}
            type="button"
            onClick={ch.onClick}
            className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              ch.active ? 'bg-[#F58020] text-white' : 'border border-neutral-200 bg-white text-[#4A4A4A]'
            }`}
          >
            {ch.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs text-[#333333]">
          <thead className="border-b bg-neutral-50 text-[11px] uppercase text-neutral-500">
            <tr>
              <th className="px-3 py-2.5">Thành viên</th>
              <th className="px-3 py-2.5">SĐT</th>
              <th className="px-3 py-2.5">Vai trò</th>
              <th className="px-3 py-2.5">Hạng & Stars</th>
              <th className="px-3 py-2.5">Đơn vé</th>
              <th className="px-3 py-2.5">Trạng thái</th>
              <th className="px-3 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={7} className="px-3 py-6 text-center text-neutral-400">Đang tải...</td></tr>}
            {!isLoading && (data?.items ?? []).map((u) => (
              <tr key={u.id} className="hover:bg-neutral-50">
                <td className="px-3 py-2.5"><p className="font-bold">{u.name}</p><p className="text-[11px] text-neutral-500">{u.email}</p></td>
                <td className="px-3 py-2.5">{u.phone || '—'}</td>
                <td className="px-3 py-2.5"><span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#034EA2]">{u.role}</span></td>
                <td className="px-3 py-2.5"><span className="font-semibold">{u.tier}</span> • <span className="font-bold text-[#F58020]">{u.starsBalance} ★</span></td>
                <td className="px-3 py-2.5 font-semibold">{u.bookingsCount}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => setSelectedId(u.id)} className="rounded border border-[#034EA2] px-2.5 py-1 text-[11px] font-bold text-[#034EA2] hover:bg-blue-50">
                    Chi tiết
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && <AdminPaginationBar page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
      <AdminUserDetailModal userId={selectedId} currentUserId={currentUserId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
