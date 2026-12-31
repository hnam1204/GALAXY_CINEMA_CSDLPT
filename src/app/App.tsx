import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { authKeys, setCurrentSession, useAuthStore } from '@/features/auth';
import { ApiError } from '@/shared/api/httpClient';
import { mapApiErrorToFeedback, useFeedbackStore } from '@/shared/feedback';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { router } from './router';
import { bindBookingSession } from './bindBookingSession';

function handleGlobalApiError(error: unknown, queryClient: QueryClient) {
  if (!(error instanceof ApiError)) return;
  const openDialog = useFeedbackStore.getState().openDialog;

  if (error.code === 'CSRF_FORBIDDEN') {
    const mapped = mapApiErrorToFeedback(error);
    openDialog({
      dedupeKey: 'CSRF_ERROR',
      priority: 0,
      tone: 'warning',
      title: mapped.title,
      message: mapped.message,
      dismissible: false,
      confirmLabel: 'Tải lại trang',
      onConfirm: () => window.location.reload(),
    });
    return;
  }

  if (error.code === 'RATE_LIMITED' || error.status === 429) {
    const mapped = mapApiErrorToFeedback(error);
    openDialog({
      dedupeKey: 'RATE_LIMITED',
      priority: 1,
      tone: 'warning',
      title: mapped.title,
      message: mapped.message,
      confirmLabel: 'Đã hiểu',
    });
    return;
  }

  if (error.status === 401 || error.code === 'UNAUTHORIZED') {
    if (error.code === 'INVALID_CREDENTIALS') return;
    const hadSession = Boolean(queryClient.getQueryData(authKeys.me));
    if (!hadSession) return;
    setCurrentSession(queryClient, null);
    const path = window.location.pathname;
    const isProtected = path.startsWith('/booking') || path.startsWith('/tai-khoan') || path.startsWith('/admin');
    if (!isProtected) return;
    const mapped = mapApiErrorToFeedback(error);
    openDialog({
      dedupeKey: 'SESSION_EXPIRED',
      priority: 0,
      tone: 'warning',
      title: mapped.title,
      message: mapped.message,
      dismissible: false,
      confirmLabel: 'Đăng nhập lại',
      onConfirm: () => {
        useAuthStore.getState().openAuthModal('login');
      },
    });
  }
}

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.queryKey[0] === 'auth' && query.queryKey[1] === 'me') return;
      handleGlobalApiError(error, queryClient);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      handleGlobalApiError(error, queryClient);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  useEffect(bindBookingSession, []);
  const sessionVersion = useAuthStore((s) => s.sessionVersion);
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider key={sessionVersion} router={router} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
