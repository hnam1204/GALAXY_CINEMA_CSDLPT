import { useState } from 'react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import { useForgotPasswordMutation } from '../model/useAuthQueries';

interface ForgotPasswordFormProps {
  onError: (message: string) => void;
  onSent: (email: string) => void;
}

export function ForgotPasswordForm({ onError, onSent }: ForgotPasswordFormProps) {
  const forgotMutation = useForgotPasswordMutation();
  const [email, setEmail] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    onError('');
    if (!email.includes('@')) {
      onError('Vui lòng nhập Email hợp lệ.');
      return;
    }
    try {
      await forgotMutation.mutateAsync(email.trim());
      onSent(email.trim());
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
      <Button type="submit" disabled={forgotMutation.isPending} className="w-full py-2.5 uppercase">
        {forgotMutation.isPending ? 'Đang gửi...' : 'Gửi Yêu Cầu'}
      </Button>
    </form>
  );
}
