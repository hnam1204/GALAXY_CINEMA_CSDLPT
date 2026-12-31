import { SafeImage } from '@/shared/ui/SafeImage';
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { GALAXY_ASSETS } from '@/shared/config/constants';
import { useAuthStore } from '../model/authStore';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

export function AuthModal() {
  const { isAuthModalOpen, authModalTab, authModalNotice, closeAuthModal, setAuthModalTab } =
    useAuthStore();
  const [error, setError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const reset = () => {
    setError('');
    setForgotSent(false);
  };
  useEffect(() => {
    if (!isAuthModalOpen) reset();
  }, [isAuthModalOpen]);
  const changeTab = (tab: 'login' | 'register' | 'forgot') => {
    reset();
    setAuthModalTab(tab);
  };
  const title =
    authModalTab === 'login'
      ? 'Đăng Nhập Tài Khoản'
      : authModalTab === 'register'
        ? 'Đăng Ký Thành Viên G-Star'
        : 'Quên Mật Khẩu';
  return (
    <Modal open={isAuthModalOpen} onClose={() => closeAuthModal(false)} maxWidthClass="max-w-md">
      <div className="max-h-[90dvh] space-y-4 overflow-y-auto p-6">
        <div className="space-y-2 text-center">
          <SafeImage src={GALAXY_ASSETS.logo} alt="CINEMAVERSE" className="mx-auto h-10 w-auto object-contain" />
          <h3 className="text-lg font-extrabold text-[#333333]">{title}</h3>
          {authModalNotice && (
            <p className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-[#034ea2]">
              {authModalNotice}
            </p>
          )}
        </div>
        {error && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {error}
          </div>
        )}
        {forgotSent ? (
          <div className="space-y-4 text-center">
            <p className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
              Hướng dẫn khôi phục mật khẩu đã được gửi.
            </p>
            <Button type="button" onClick={() => changeTab('login')} className="w-full">
              Quay lại Đăng Nhập
            </Button>
          </div>
        ) : authModalTab === 'login' ? (
          <LoginForm onForgot={() => changeTab('forgot')} onError={setError} />
        ) : authModalTab === 'register' ? (
          <RegisterForm onError={setError} />
        ) : (
          <ForgotPasswordForm onError={setError} onSent={() => setForgotSent(true)} />
        )}
        {!forgotSent && (
          <div className="border-t border-neutral-100 pt-3 text-center text-xs text-neutral-500">
            {authModalTab === 'login' ? (
              <>
                Bạn chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => changeTab('register')}
                  className="font-bold text-[#f58020] hover:underline"
                >
                  Đăng ký ngay
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => changeTab('login')}
                  className="font-bold text-[#f58020] hover:underline"
                >
                  Đăng nhập
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
