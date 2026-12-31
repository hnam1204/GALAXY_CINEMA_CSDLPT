import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, Gift, Ticket, User } from 'lucide-react';
import {
  MemberProfileTab,
  MemberRewardsTab,
  MemberTicketsTab,
  useAuthStore,
  useCurrentUser,
  useLogoutMutation,
  useMemberTickets,
} from '@/features/auth';
import { Button } from '@/shared/ui/Button';
import { formatDisplayName, getAvatarInitials } from '@/shared/lib/format';
import { QueryLoadingState } from '@/shared/ui/QueryState';

type MemberTab = 'profile' | 'tickets' | 'rewards';

export default function MemberPage() {
  const [params] = useSearchParams();
  const initialTab = params.get('tab');
  const [tab, setTab] = useState<MemberTab>(
    initialTab === 'tickets' ? 'tickets' : initialTab === 'rewards' ? 'rewards' : 'profile',
  );
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const { data: user, isLoading } = useCurrentUser();
  const { data: tickets } = useMemberTickets(Boolean(user));
  const logoutMutation = useLogoutMutation();

  if (isLoading) return <QueryLoadingState />;

  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-20 text-center">
        <Award className="mx-auto h-12 w-12 text-[#f58020]" />
        <h1 className="text-xl font-extrabold text-[#333333]">Thành Viên G-Star</h1>
        <p className="text-sm text-neutral-500">
          Vui lòng đăng nhập để xem thông tin tài khoản, điểm Stars và lịch sử đặt vé.
        </p>
        <div className="flex justify-center gap-3">
          <Button onClick={() => openAuthModal('login')}>Đăng Nhập</Button>
          <Button variant="outline" onClick={() => openAuthModal('register')}>
            Đăng Ký Mới
          </Button>
        </div>
      </div>
    );
  }

  const tabs: { id: MemberTab; label: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Thông tin tài khoản', icon: User },
    { id: 'tickets', label: tickets ? `Lịch sử đặt vé (${tickets.pages[0].total})` : 'Lịch sử đặt vé', icon: Ticket },
    { id: 'rewards', label: 'Đổi điểm Stars', icon: Gift },
  ];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4">
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f58020] text-2xl font-extrabold text-white">
            {getAvatarInitials(user.name)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#333333]">{formatDisplayName(user.name)}</h2>
            <p className="text-xs text-neutral-500">{user.email}</p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <span className="rounded bg-[#034ea2] px-2.5 py-1 text-xs font-bold text-white">
              Hạng {user.tier}
            </span>{' '}
            <span className="rounded bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#f58020]">
              {user.stars} Stars
            </span>
          </div>
        </div>
        <nav className="space-y-1 rounded-lg border border-neutral-200 bg-white p-2 text-sm font-semibold">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex w-full items-center gap-2.5 rounded px-3.5 py-2.5 text-left ${
                tab === id ? 'bg-orange-50 text-[#f58020]' : 'text-[#333333] hover:bg-neutral-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="lg:col-span-8">
        {tab === 'profile' && (
          <MemberProfileTab user={user} onLogout={() => logoutMutation.mutate()} />
        )}
        {tab === 'tickets' && <MemberTicketsTab />}
        {tab === 'rewards' && <MemberRewardsTab user={user} />}
      </div>
    </div>
  );
}
