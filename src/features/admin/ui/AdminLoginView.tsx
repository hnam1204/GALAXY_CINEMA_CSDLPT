import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useCurrentUser, useLoginMutation, useLogoutMutation } from '@/features/auth';
import { ROUTES } from '@/shared/config/constants';
import { mapApiErrorToFeedback } from '@/shared/feedback';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';
import { QueryLoadingState } from '@/shared/ui/QueryState';
import { useAdminTheme } from '../model/useAdminTheme';
import { ADM_BTN_PRIMARY, ADM_INPUT_CLS, AdminField } from './kit';
import './kit/adminTheme.css';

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

  return (
    <div data-admin-theme={theme} className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        {!user ? (
          <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#034EA2] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Về trang bán vé khách hàng
          </Link>
        ) : <span />}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
          className="adm-surface adm-row inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors"
        >
          {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-[#034EA2]" />}
          <span>{isDark ? 'Sáng' : 'Tối'}</span>
        </button>
      </div>

      <div className="adm-surface w-full max-w-md rounded-2xl border p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#034EA2] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#F58020]">CINEMAVERSE Portal</p>
          <h1 className="mt-1 text-xl font-extrabold">Đăng Nhập Quản Trị</h1>
          <p className="adm-muted mt-1 text-xs">
            Dành riêng cho Quản trị viên (ADMIN) và Nhân viên rạp (STAFF)
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-600">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <AdminField label="Email nội bộ" htmlFor="adm-login-email" required>
            <input
              id="adm-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@cinemaverse.vn"
              className={`${ADM_INPUT_CLS} py-2.5 text-sm`}
            />
          </AdminField>
          <AdminField label="Mật khẩu" htmlFor="adm-login-pass" required>
            <input
              id="adm-login-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className={`${ADM_INPUT_CLS} py-2.5 text-sm`}
            />
          </AdminField>
          <button
            type="submit"
            disabled={loginMutation.isPending || logoutMutation.isPending}
            className={`${ADM_BTN_PRIMARY} w-full py-2.5 text-xs uppercase tracking-wide`}
          >
            {loginMutation.isPending ? 'Đang xác thực...' : 'Đăng nhập cổng quản trị'}
          </button>
        </form>
      </div>
    </div>
  );
}
