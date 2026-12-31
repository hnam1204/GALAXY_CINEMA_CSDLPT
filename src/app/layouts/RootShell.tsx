import { Outlet } from 'react-router-dom';
import { AuthModal } from '@/features/auth';
import { FeedbackDialogHost, ToastViewport } from '@/shared/feedback';
import { RouteProgressBar } from '@/shared/ui/RouteProgressBar';

export function RootShell() {
  return (
    <>
      <RouteProgressBar />
      <Outlet />
      <AuthModal />
      <FeedbackDialogHost />
      <ToastViewport />
    </>
  );
}
