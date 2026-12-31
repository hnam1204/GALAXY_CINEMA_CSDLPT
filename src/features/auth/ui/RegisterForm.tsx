import { useState } from 'react';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { Button } from '@/shared/ui/Button';
import type { UserGender } from '../model/auth.types';
import { useRegisterMutation } from '../model/useAuthQueries';
import { BirthDateSelect } from './BirthDateSelect';

export function RegisterForm({ onError }: { onError: (message: string) => void }) {
  const registerMutation = useRegisterMutation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: '' as '' | UserGender,
    birthDate: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    onError('');
    if (form.name.trim().length < 2) return onError('Họ và tên phải có ít nhất 2 ký tự.');
    if (!/^0\d{9}$/.test(form.phone.replace(/\s+/g, '').trim()))
      return onError('Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0.');
    if (!form.gender) return onError('Vui lòng chọn giới tính.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate) || form.birthDate.includes('-00'))
      return onError('Vui lòng chọn đầy đủ ngày, tháng, năm sinh.');
    if (form.password.length < 6) return onError('Mật khẩu phải có ít nhất 6 ký tự.');
    if (form.password !== form.confirmPassword) return onError('Mật khẩu xác nhận không khớp.');
    if (!form.acceptTerms) return onError('Vui lòng đồng ý Điều khoản dịch vụ và Chính sách bảo mật.');
    try {
      await registerMutation.mutateAsync({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s+/g, '').trim(),
        gender: form.gender,
        birthDate: form.birthDate,
        password: form.password,
        confirmPassword: form.confirmPassword,
        acceptTerms: true,
      });
    } catch (error) {
      onError(mapApiErrorToFeedback(error).message);
    }
  };

  const inputClass = 'mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#f58020]';

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-xs font-semibold text-[#333333]">
        Họ và tên
        <input type="text" required value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Nguyễn Văn A" className={inputClass} />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Email
        <input type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="Nhập Email" className={inputClass} />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Số điện thoại
        <input type="tel" required value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="0901234567" className={inputClass} />
      </label>
      <div className="space-y-1 text-xs font-semibold text-[#333333]">
        <span>Giới tính</span>
        <div className="flex gap-5 pt-0.5 font-medium">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="radio" name="registerGender" value="MALE" checked={form.gender === 'MALE'} onChange={() => update('gender', 'MALE')} className="accent-[#f58020]" />
            Nam
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="radio" name="registerGender" value="FEMALE" checked={form.gender === 'FEMALE'} onChange={() => update('gender', 'FEMALE')} className="accent-[#f58020]" />
            Nữ
          </label>
        </div>
      </div>
      <div className="space-y-1 text-xs font-semibold text-[#333333]">
        <span>Ngày sinh</span>
        <BirthDateSelect value={form.birthDate} onChange={(val) => update('birthDate', val)} />
      </div>
      <label className="block text-xs font-semibold text-[#333333]">
        Mật khẩu
        <input type="password" required value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Tối thiểu 6 ký tự" className={inputClass} />
      </label>
      <label className="block text-xs font-semibold text-[#333333]">
        Nhập lại mật khẩu
        <input type="password" required value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} placeholder="Nhập lại mật khẩu" className={inputClass} />
      </label>
      <label className="flex cursor-pointer items-start gap-2 text-xs text-neutral-600">
        <input type="checkbox" checked={form.acceptTerms} onChange={(e) => update('acceptTerms', e.target.checked)} className="mt-0.5 accent-[#f58020]" />
        <span>Tôi đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của CINEMAVERSE.</span>
      </label>
      <Button type="submit" disabled={registerMutation.isPending} className="w-full py-2.5 uppercase">
        {registerMutation.isPending ? 'Đang đăng ký...' : 'Hoàn Tất Đăng Ký'}
      </Button>
    </form>
  );
}
