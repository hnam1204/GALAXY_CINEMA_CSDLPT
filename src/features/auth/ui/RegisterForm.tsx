import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { useRegisterMutation } from '../model/useAuthQueries';

export function RegisterForm({ onError }: { onError: (message: string) => void }) {
  const registerMutation = useRegisterMutation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    onError('');
    if (form.password.length < 6) {
      onError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (!form.name.trim() || !form.phone.trim()) {
      onError('Vui lòng điền đầy đủ họ tên và số điện thoại.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      onError('Mật khẩu xác nhận không khớp.');
      return;
    }
    try {
      await registerMutation.mutateAsync({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Đăng ký thất bại.');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <label className="block text-xs font-semibold text-[#333333]">
        Họ và tên
        <input
          type="text"
          required
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="Nguyễn Văn A"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Số điện thoại
        <input
          type="tel"
          required
          value={form.phone}
          onChange={(e) => update('phone', e.target.value)}
          placeholder="0901234567"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Email
        <input
          type="email"
          required
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          placeholder="Nhập Email"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Mật khẩu
        <input
          type="password"
          required
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          placeholder="Tối thiểu 6 ký tự"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Xác nhận mật khẩu
        <input
          type="password"
          required
          value={form.confirmPassword}
          onChange={(e) => update('confirmPassword', e.target.value)}
          placeholder="Nhập lại mật khẩu"
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]"
        />
      </label>
      <Button
        type="submit"
        disabled={registerMutation.isPending}
        className="w-full py-2.5 uppercase"
      >
        {registerMutation.isPending ? 'Đang đăng ký...' : 'Hoàn Tất Đăng Ký'}
      </Button>
    </form>
  );
}
