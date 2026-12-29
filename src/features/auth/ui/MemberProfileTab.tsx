import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { MemberUser } from '../model/auth.types';
import { useUpdateProfileMutation } from '../model/useAuthQueries';

interface MemberProfileTabProps {
  user: MemberUser;
  onLogout: () => void;
}

export function MemberProfileTab({ user, onLogout }: MemberProfileTabProps) {
  const updateProfile = useUpdateProfileMutation();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setName(user.name);
    setPhone(user.phone);
  }, [user.name, user.phone]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    try {
      await updateProfile.mutateAsync({ name: name.trim(), phone: phone.trim() });
      setFeedback({ type: 'ok', text: 'Đã cập nhật thông tin tài khoản.' });
    } catch (error) {
      setFeedback({
        type: 'err',
        text: error instanceof Error ? error.message : 'Cập nhật thất bại.',
      });
    }
  };

  return (
    <div className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6">
      <SectionHeading title="THÔNG TIN CÁ NHÂN" />

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 pt-2 text-sm sm:grid-cols-2">
        <label className="block text-xs font-semibold text-neutral-600">
          Họ và tên
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#f58020]"
          />
        </label>
        <label className="block text-xs font-semibold text-neutral-600">
          Số điện thoại
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#f58020]"
          />
        </label>
        <div>
          <p className="text-xs text-neutral-500">Email</p>
          <p className="mt-1 font-bold text-[#333333]">{user.email}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Điểm tích lũy</p>
          <p className="mt-1 font-bold text-[#f58020]">
            {user.stars} Stars ({user.tier})
          </p>
        </div>

        {feedback && (
          <p
            className={`sm:col-span-2 text-xs font-semibold ${
              feedback.type === 'ok' ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {feedback.text}
          </p>
        )}

        <div className="sm:col-span-2 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-4">
          <Button type="submit" size="sm" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onLogout}>
            Đăng xuất tài khoản
          </Button>
        </div>
      </form>
    </div>
  );
}
