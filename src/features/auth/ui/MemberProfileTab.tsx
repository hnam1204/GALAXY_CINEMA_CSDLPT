import { useEffect, useState } from 'react';
import { Gift, Lock } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { formatDisplayName, splitDisplayName } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { MemberUser, UserGender } from '../model/auth.types';
import { useUpdateProfileMutation } from '../model/useAuthQueries';
import { BirthDateSelect } from './BirthDateSelect';
import { MemberPasswordForm } from './MemberPasswordForm';

interface MemberProfileTabProps {
  user: MemberUser;
  onLogout: () => void;
}

export function MemberProfileTab({ user, onLogout }: MemberProfileTabProps) {
  const updateProfile = useUpdateProfileMutation();
  const initialSplit = splitDisplayName(user.name);
  const [lastAndMiddle, setLastAndMiddle] = useState(initialSplit.lastAndMiddle);
  const [firstName, setFirstName] = useState(initialSplit.firstName);
  const [phone, setPhone] = useState(user.phone);
  const [gender, setGender] = useState<'' | UserGender>(user.gender ?? '');
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');

  useEffect(() => {
    const next = splitDisplayName(user.name);
    setLastAndMiddle(next.lastAndMiddle);
    setFirstName(next.firstName);
    setPhone(user.phone);
    setGender(user.gender ?? '');
    setBirthDate(user.birthDate ?? '');
  }, [user.birthDate, user.gender, user.name, user.phone]);

  const combinedName = formatDisplayName(`${lastAndMiddle.trim()} ${firstName.trim()}`);
  const normalizedPhone = phone.replace(/\s+/g, '').trim();
  const isDirty =
    combinedName !== formatDisplayName(user.name) ||
    normalizedPhone !== user.phone ||
    (gender || null) !== (user.gender ?? null) ||
    (birthDate || null) !== (user.birthDate ?? null);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && !birthDate.includes('-00');
    const { openDialog } = useFeedbackStore.getState();
    try {
      await updateProfile.mutateAsync({
        name: combinedName,
        phone: normalizedPhone,
        gender: gender || null,
        birthDate: validBirth ? birthDate : null,
      });
      openDialog({
        dedupeKey: 'PROFILE_UPDATE_OK',
        tone: 'success',
        title: 'Cập nhật thông tin thành công',
        message: 'Thông tin cá nhân của bạn đã được lưu vào hệ thống CINEMAVERSE.',
        confirmLabel: 'Đã hiểu',
      });
    } catch (error) {
      const mapped = mapApiErrorToFeedback(error);
      openDialog({
        dedupeKey: 'PROFILE_UPDATE_ERR',
        tone: 'danger',
        title: mapped.title,
        message: mapped.message,
        confirmLabel: 'Đóng',
      });
    }
  };

  const confirmLogout = () => {
    useFeedbackStore.getState().openDialog({
      dedupeKey: 'CONFIRM_LOGOUT',
      tone: 'warning',
      title: 'Đăng xuất tài khoản?',
      message: 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản thành viên CINEMAVERSE?',
      confirmLabel: 'Đăng xuất',
      cancelLabel: 'Ở lại',
      onConfirm: () => { onLogout(); },
    });
  };

  const inputClass =
    'mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm font-semibold text-[#333333] outline-none focus:border-[#f58020]';

  return (
    <div className="space-y-6">
      <div className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6">
        <SectionHeading title="THÔNG TIN CÁ NHÂN" />
        {!user.birthDate && (
          <div className="flex items-center gap-2 rounded-md border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-medium text-[#b85a0b]">
            <Gift className="h-4 w-4 shrink-0 text-[#f58020]" />
            <span>Cập nhật Ngày sinh để nhận quà Combo 2 vào tháng sinh nhật.</span>
          </div>
        )}
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 pt-1 text-sm sm:grid-cols-2">
          <label className="block text-xs font-semibold text-neutral-600">
            Họ và tên đệm
            <input type="text" value={lastAndMiddle} onChange={(e) => setLastAndMiddle(e.target.value)} placeholder="VD: Nguyễn Hải" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-neutral-600">
            Tên
            <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="VD: Nam" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-neutral-600">
            Số điện thoại
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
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
            <p className="flex items-center gap-1 text-xs font-semibold text-neutral-600">
              <Lock className="h-3.5 w-3.5 text-neutral-400" /> Email đăng nhập
            </p>
            <p className="mt-1 font-bold text-[#333333]">{user.email}</p>
            <p className="text-[11px] text-neutral-400">Email dùng để định danh, không thể tự chỉnh sửa.</p>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-4">
            <Button type="submit" size="sm" disabled={!isDirty || updateProfile.isPending}>
              {updateProfile.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={confirmLogout}>
              Đăng xuất tài khoản
            </Button>
          </div>
        </form>
      </div>
      <MemberPasswordForm />
    </div>
  );
}
