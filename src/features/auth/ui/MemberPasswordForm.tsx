import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useChangePasswordMutation } from '../model/useAuthQueries';

export function MemberPasswordForm() {
  const changePassword = useChangePasswordMutation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const { openDialog } = useFeedbackStore.getState();
    if (newPassword.length < 6) {
      openDialog({
        dedupeKey: 'CHANGE_PWD_ERR',
        tone: 'danger',
        title: 'Mật khẩu mới chưa hợp lệ',
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự.',
        confirmLabel: 'Kiểm tra lại',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      openDialog({
        dedupeKey: 'CHANGE_PWD_ERR',
        tone: 'danger',
        title: 'Xác nhận mật khẩu chưa khớp',
        message: 'Mật khẩu xác nhận không trùng với mật khẩu mới.',
        confirmLabel: 'Kiểm tra lại',
      });
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      openDialog({
        dedupeKey: 'CHANGE_PWD_OK',
        tone: 'success',
        title: 'Đổi mật khẩu thành công',
        message: 'Mật khẩu tài khoản của bạn đã được cập nhật an toàn.',
        confirmLabel: 'Đã hiểu',
      });
    } catch (error) {
      const mapped = mapApiErrorToFeedback(error);
      openDialog({
        dedupeKey: 'CHANGE_PWD_ERR',
        tone: 'danger',
        title: mapped.title,
        message: mapped.message,
        confirmLabel: 'Đóng',
      });
    }
  };

  const inputClass =
    'mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm text-[#333333] outline-none focus:border-[#f58020]';

  return (
    <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-[#f58020]" />
        <SectionHeading title="ĐỔI MẬT KHẨU" />
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
        <label className="block text-xs font-semibold text-neutral-600">
          Mật khẩu hiện tại
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Nhập mật khẩu hiện tại"
            className={inputClass}
          />
        </label>
        <label className="block text-xs font-semibold text-neutral-600">
          Mật khẩu mới
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Tối thiểu 6 ký tự"
            className={inputClass}
          />
        </label>
        <label className="block text-xs font-semibold text-neutral-600">
          Xác nhận mật khẩu mới
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            className={inputClass}
          />
        </label>
        <div className="sm:col-span-3 pt-1">
          <Button type="submit" size="sm" disabled={changePassword.isPending}>
            {changePassword.isPending ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </Button>
        </div>
      </form>
    </div>
  );
}
