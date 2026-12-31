import { useEffect, useState } from 'react';
import { useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { MemberUser, UserGender } from '../model/auth.types';
import { useUpdateProfileMutation } from '../model/useAuthQueries';
import { BirthDateSelect } from './BirthDateSelect';

interface MemberProfileTabProps {
  user: MemberUser;
  onLogout: () => void;
}

export function MemberProfileTab({ user, onLogout }: MemberProfileTabProps) {
  const updateProfile = useUpdateProfileMutation();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [gender, setGender] = useState<'' | UserGender>(user.gender ?? '');
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setName(user.name);
    setPhone(user.phone);
    setGender(user.gender ?? '');
    setBirthDate(user.birthDate ?? '');
  }, [user.birthDate, user.gender, user.name, user.phone]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && !birthDate.includes('-00');
    try {
      await updateProfile.mutateAsync({
        name: name.trim(),
        phone: phone.replace(/\s+/g, '').trim(),
        gender: gender || null,
        birthDate: validBirth ? birthDate : null,
      });
      setFeedback({ type: 'ok', text: 'Đã cập nhật thông tin tài khoản.' });
      useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Lưu hồ sơ thành công.' });
    } catch (error) {
      setFeedback({ type: 'err', text: error instanceof Error ? error.message : 'Cập nhật thất bại.' });
    }
  };

  return (
    <div className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6">
      <SectionHeading title="THÔNG TIN CÁ NHÂN" />
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 pt-2 text-sm sm:grid-cols-2">
        <label className="block text-xs font-semibold text-neutral-600">
          Họ và tên
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#f58020]" />
        </label>
        <label className="block text-xs font-semibold text-neutral-600">
          Số điện thoại
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#f58020]" />
        </label>
        <div className="space-y-1 text-xs font-semibold text-neutral-600">
          <span>Giới tính</span>
          <div className="flex gap-5 pt-2 font-semibold text-[#333333]">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" name="profileGender" value="MALE" checked={gender === 'MALE'} onChange={() => setGender('MALE')} className="accent-[#f58020]" />
              Nam
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="radio" name="profileGender" value="FEMALE" checked={gender === 'FEMALE'} onChange={() => setGender('FEMALE')} className="accent-[#f58020]" />
              Nữ
            </label>
          </div>
        </div>
        <div className="space-y-1 text-xs font-semibold text-neutral-600">
          <span>Ngày sinh</span>
          <BirthDateSelect value={birthDate} onChange={setBirthDate} />
        </div>
        <div>
          <p className="text-xs text-neutral-500">Email</p>
          <p className="mt-1 font-bold text-[#333333]">{user.email}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Điểm tích lũy</p>
          <p className="mt-1 font-bold text-[#f58020]">
            {user.stars} Stars ({user.tier} · {Math.round(user.earnRate * 100)}%)
          </p>
        </div>
        {feedback && (
          <p className={`sm:col-span-2 text-xs font-semibold ${feedback.type === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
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
