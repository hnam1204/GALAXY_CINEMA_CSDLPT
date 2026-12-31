import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import type { MemberUser } from '@/shared/types/auth';

const PRESETS = [0, 20, 40, 60, 80, 100];

interface Props {
  user: MemberUser | null | undefined;
  pending: boolean;
  usedStars: number;
  openLogin: () => void;
  onApplyStars: (stars: number) => void;
  disabled: boolean;
}

export function Step4MemberPanel({
  user,
  pending,
  usedStars,
  openLogin,
  onApplyStars,
  disabled,
}: Props) {
  const maxStars = user ? Math.min(100, user.stars) : 0;
  const [draftStars, setDraftStars] = useState(usedStars);
  const expiryYear = user?.starsExpiresAt?.slice(0, 4) || String(new Date().getFullYear());

  useEffect(() => {
    setDraftStars(usedStars);
  }, [usedStars]);

  const stepBy = (delta: number) => {
    const base = draftStars === 0 ? 20 : draftStars + delta;
    const clamped = Math.max(20, Math.min(maxStars, base));
    setDraftStars(clamped);
    onApplyStars(clamped);
  };

  return (
    <div className="space-y-3 rounded-md border border-neutral-100 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#333333]">
          <Award className="h-5 w-5 text-[#f58020]" />
          Thông Tin Nhận Vé
        </h3>
        {!user && (
          <button type="button" onClick={openLogin} className="text-xs font-bold text-[#034ea2] hover:underline">
            Đăng nhập tích điểm Stars
          </button>
        )}
      </div>
      {user ? (
        <div className="space-y-2.5 text-xs text-neutral-600">
          <p>
            Thành viên: <strong className="text-[#333333]">{user.name}</strong> ({user.email}) · Hạng{' '}
            <strong className="text-[#034ea2]">{user.tier}</strong>
          </p>
          <p className="text-[11px] text-neutral-500">
            Số dư khả dụng: <strong className="text-[#f58020]">{user.stars} Stars</strong> (1 Star = 1.000đ · Hạn dùng 31/12/{expiryYear})
          </p>
          {maxStars < 20 && !pending && (
            <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-[11px] text-neutral-600">
              Cần tối thiểu 20 Stars để đổi giảm giá trực tiếp (1 Star = 1.000đ).
            </p>
          )}
          {maxStars >= 20 && !pending && (
            <div className="space-y-2 rounded border border-blue-100 bg-blue-50/40 p-3">
              <p className="font-semibold text-[#034ea2]">Đổi điểm Stars (20 – {maxStars} Stars / giao dịch)</p>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.filter((preset) => preset === 0 || preset <= maxStars).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={disabled}
                    onClick={() => onApplyStars(preset)}
                    className={`rounded border px-2.5 py-1 text-xs font-semibold transition ${
                      usedStars === preset
                        ? 'border-[#f58020] bg-[#f58020] text-white'
                        : 'border-neutral-300 bg-white text-[#333333] hover:border-[#f58020]'
                    }`}
                  >
                    {preset === 0 ? 'Không dùng' : `${preset} Stars`}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button type="button" aria-label="Giảm Stars" disabled={disabled || draftStars <= 20} onClick={() => stepBy(-1)} className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-bold disabled:opacity-40">-</button>
                <input
                  type="number"
                  aria-label="Số điểm Stars muốn đổi"
                  min={20}
                  max={maxStars}
                  value={draftStars || ''}
                  placeholder="20 - 100"
                  onChange={(e) => setDraftStars(Number(e.target.value) || 0)}
                  className="w-24 rounded border border-neutral-300 bg-white px-2 py-1 text-center font-semibold text-[#333333] outline-none focus:border-[#f58020]"
                />
                <button type="button" aria-label="Tăng Stars" disabled={disabled || draftStars >= maxStars} onClick={() => stepBy(1)} className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-bold disabled:opacity-40">+</button>
                <button
                  type="button"
                  disabled={disabled || draftStars < 20 || draftStars > maxStars}
                  onClick={() => onApplyStars(draftStars)}
                  className="rounded bg-[#034ea2] px-3 py-1 font-semibold text-white hover:bg-[#023b7d] disabled:opacity-40"
                >
                  Đổi điểm
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-neutral-500">Đang đặt vé với tư cách <strong>Khách vãng lai</strong>.</p>
      )}
    </div>
  );
}
