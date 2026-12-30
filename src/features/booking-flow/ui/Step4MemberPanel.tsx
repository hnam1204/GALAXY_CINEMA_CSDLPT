import { Award } from 'lucide-react';
import type { MemberUser } from '@/features/auth/model/auth.types';

interface Props {
  user: MemberUser | null | undefined;
  pending: boolean;
  usedStars: number;
  openLogin: () => void;
  toggleStars: () => void;
  disabled: boolean;
}

export function Step4MemberPanel({ user, pending, usedStars, openLogin, toggleStars, disabled }: Props) {
  return (
    <div className="space-y-2 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]"><Award className="h-5 w-5 text-[#f58020]" />Thông Tin Nhận Vé</h3>
        {!user && <button type="button" onClick={openLogin} className="text-xs font-bold text-[#034ea2] hover:underline">Đăng nhập tích điểm Stars</button>}
      </div>
      {user ? <div className="space-y-1 text-xs text-neutral-600">
        <p>Thành viên: <strong className="text-[#333333]">{user.name}</strong> ({user.email})</p>
        {user.stars >= 20 && !pending && <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold text-[#034ea2]">
          <input type="checkbox" checked={usedStars > 0} disabled={disabled} onChange={toggleStars} className="accent-[#f58020]" />
          Dùng 20 Stars để giảm 20.000 đ (hiện có {user.stars} Stars)
        </label>}
      </div> : <p className="text-xs text-neutral-500">Đang đặt vé với tư cách <strong>Khách vãng lai</strong>.</p>}
    </div>
  );
}
