import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useFeedbackStore, type FeedbackTone } from './feedbackStore';

const TONE_STYLE: Record<FeedbackTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  info: 'border-blue-200 bg-blue-50 text-[#034EA2]',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-red-200 bg-red-50 text-red-900',
};

function ToneIcon({ tone }: { tone: FeedbackTone }) {
  if (tone === 'success') return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />;
  if (tone === 'warning') return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />;
  if (tone === 'danger') return <XCircle className="h-4 w-4 shrink-0 text-red-600" />;
  return <Info className="h-4 w-4 shrink-0 text-[#034EA2]" />;
}

export function ToastViewport() {
  const toasts = useFeedbackStore((state) => state.toasts);
  const dismissToast = useFeedbackStore((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-3 top-3 z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:top-auto sm:items-end"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          data-testid="feedback-toast"
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${TONE_STYLE[toast.tone]}`}
        >
          <ToneIcon tone={toast.tone} />
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Đóng thông báo"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
