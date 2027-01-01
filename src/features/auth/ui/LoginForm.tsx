import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { useLoginMutation } from '../model/useAuthQueries';

interface LoginFormProps {
  onForgot: () => void;
  onError: (message: string) => void;
}

export function LoginForm({ onForgot, onError }: LoginFormProps) {
  const loginMutation = useLoginMutation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    onError('');
    if (password.length < 6) {
      onError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    try {
      const user = await loginMutation.mutateAsync({ email: email.trim(), password });
      if (user.role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'STAFF') navigate('/admin/checkin', { replace: true });
    } catch (error) {
      onError(mapApiErrorToFeedback(error).message);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <label className="block text-xs font-semibold text-[#333333]">
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập Email"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Mật khẩu
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Tối thiểu 6 ký tự"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onForgot}
          className="text-xs font-medium text-[#034ea2] hover:underline"
        >
          Quên mật khẩu?
        </button>
      </div>
      <Button type="submit" disabled={loginMutation.isPending} className="w-full py-2.5 uppercase">
        {loginMutation.isPending ? 'Đang xử lý...' : 'Đăng Nhập'}
      </Button>
    </form>
  );
}
