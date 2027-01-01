import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useCurrentUser, useLoginMutation, useLogoutMutation } from '@/features/auth';
import { ROUTES } from '@/shared/config/constants';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { Button } from '@/shared/ui/Button';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminTheme } from '../model/useAdminTheme';

const STAFF_PATHS = ['/admin/dashboard', '/admin/orders', '/admin/checkin', '/admin/alerts', '/admin/showtimes'];
const REJECT_MSG_KEY = 'cv_admin_login_err';

function resolveAdminTarget(role: string, nextParam: string | null): string {
  const isSafeAdmin = Boolean(nextParam && nextParam.startsWith('/admin/') && !nextParam.startsWith('/admin/login') && !nextParam.includes('//'));
  if (role === 'ADMIN') return isSafeAdmin && nextParam ? nextParam : '/admin/dashboard';
  if (isSafeAdmin && nextParam && STAFF_PATHS.some((p) => nextParam === p || nextParam.startsWith(`${p}?`))) {
    return nextParam;
  }
  return '/admin/checkin';
}

export function AdminLoginView() {
  useDocumentMeta('Đăng Nhập Quản Trị | CINEMAVERSE Portal', 'Cổng đăng nhập nội bộ hệ thống quản trị CINEMAVERSE.');
  const { data: user, isLoading } = useCurrentUser();
  const loginMutation = useLoginMutation();
  const logoutMutation = useLogoutMutation();
  const { theme, isDark, toggleTheme } = useAdminTheme();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(() => {
    const saved = window.sessionStorage.getItem(REJECT_MSG_KEY) ?? '';
    if (saved) window.sessionStorage.removeItem(REJECT_MSG_KEY);
    return saved;
  });

  if (isLoading) return <QueryLoadingState />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'STAFF') return <Navigate to="/admin/checkin" replace />;

  const nextParam = searchParams.get('next');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    if (password.length < 6) {
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    try {
      const signedIn = await loginMutation.mutateAsync({ email: email.trim(), password });
      if (signedIn.role !== 'ADMIN' && signedIn.role !== 'STAFF') {
        const msg = 'Tài khoản khách hàng không có quyền truy cập Cổng Quản Trị.';
        window.sessionStorage.setItem(REJECT_MSG_KEY, msg);
        await logoutMutation.mutateAsync();
        setErrorMsg(msg);
        return;
      }
      navigate(resolveAdminTarget(signedIn.role, nextParam), { replace: true });
    } catch (error) {
      setErrorMsg(mapApiErrorToFeedback(error).message);
    }
  };

  const rootBg = isDark ? 'bg-slate-950 text-slate-100' : 'bg-[#F9F9F9] text-[#333333]';
  const cardBg = isDark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-neutral-200 bg-white text-[#333333]';
  const inputBg = isDark
    ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-400'
    : 'border-neutral-300 bg-white text-[#333333]';

  return (
    <div data-admin-theme={theme} className={`flex min-h-screen flex-col items-center justify-center px-4 py-10 ${rootBg}`}>
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#034EA2] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Về trang bán vé khách hàng
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition-colors ${
            isDark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-neutral-200 bg-white text-[#333333]'
          }`}
        >
          {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-[#034EA2]" />}
          <span>{isDark ? 'Sáng' : 'Tối'}</span>
        </button>
      </div>

      <div className={`w-full max-w-md rounded-xl border p-6 shadow-sm sm:p-8 ${cardBg}`}>
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#034EA2] text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#F58020]">CINEMAVERSE Portal</p>
          <h1 className="mt-1 text-xl font-extrabold">Đăng Nhập Quản Trị</h1>
          <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-neutral-500'}`}>
            Dành riêng cho Quản trị viên (ADMIN) và Nhân viên rạp (STAFF)
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold">
            Email nội bộ
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@cinemaverse.vn"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#F58020] ${inputBg}`}
            />
          </label>
          <label className="block text-xs font-bold">
            Mật khẩu
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#F58020] ${inputBg}`}
            />
          </label>
          <Button type="submit" disabled={loginMutation.isPending || logoutMutation.isPending} className="w-full py-2.5 uppercase">
            {loginMutation.isPending ? 'Đang xác thực...' : 'Đăng nhập cổng quản trị'}
          </Button>
        </form>
      </div>
    </div>
  );
}
