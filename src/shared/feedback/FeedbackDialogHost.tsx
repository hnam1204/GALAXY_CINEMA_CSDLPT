import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { mapApiErrorToFeedback } from './errorMapper';
import { useFeedbackStore, type FeedbackTone } from './feedbackStore';

const ICON_BG: Record<FeedbackTone, string> = {
  danger: 'bg-red-50 text-red-600',
  warning: 'bg-amber-50 text-amber-600',
  info: 'bg-blue-50 text-[#034EA2]',
  success: 'bg-emerald-50 text-emerald-600',
};

const CONFIRM_BTN: Record<FeedbackTone, string> = {
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  warning: 'bg-[#F58020] hover:bg-[#e06d10] text-white',
  info: 'bg-[#034EA2] hover:bg-[#023b7d] text-white',
  success: 'bg-[#F58020] hover:bg-[#e06d10] text-white',
};

function DialogToneIcon({ tone }: { tone: FeedbackTone }) {
  if (tone === 'danger') return <XCircle className="h-6 w-6" />;
  if (tone === 'warning') return <AlertTriangle className="h-6 w-6" />;
  if (tone === 'success') return <CheckCircle2 className="h-6 w-6" />;
  return <Info className="h-6 w-6" />;
}

export function FeedbackDialogHost() {
  const dialog = useFeedbackStore((state) => state.dialog);
  const closeDialog = useFeedbackStore((state) => state.closeDialog);
  const [submitting, setSubmitting] = useState<'confirm' | 'secondary' | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [inlineError, setInlineError] = useState('');
  const inFlightRef = useRef(false);

  useEffect(() => {
    setInputValue(dialog?.inputConfig?.initialValue ?? '');
    setInlineError('');
    setSubmitting(null);
    inFlightRef.current = false;
  }, [dialog]);

  if (!dialog) return null;
  const isAlert = dialog.tone === 'danger' || dialog.tone === 'warning' || Boolean(dialog.onConfirm);
  const inputTooShort = Boolean(dialog.inputConfig) && inputValue.trim().length < (dialog.inputConfig?.minLength ?? 0);
  const isBusy = submitting !== null;

  const handleClose = () => {
    if (isBusy) return;
    dialog.onCancel?.();
    closeDialog();
  };

  const runAction = async (kind: 'confirm' | 'secondary') => {
    if (inFlightRef.current || (kind === 'confirm' && inputTooShort)) return;
    const handler = kind === 'confirm' ? dialog.onConfirm : dialog.onSecondary;
    if (!handler) { closeDialog(); return; }
    inFlightRef.current = true;
    setSubmitting(kind);
    setInlineError('');
    try {
      await handler(kind === 'confirm' ? inputValue.trim() : undefined);
      closeDialog();
    } catch (error) {
      setInlineError(mapApiErrorToFeedback(error).message);
    } finally {
      inFlightRef.current = false;
      setSubmitting(null);
    }
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title={dialog.title}
      description={dialog.message}
      role={isAlert ? 'alertdialog' : 'dialog'}
      dismissible={dialog.dismissible ?? true}
      isBusy={isBusy}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3.5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ICON_BG[dialog.tone]}`}>
            <DialogToneIcon tone={dialog.tone} />
          </div>
          <p className="text-sm leading-relaxed text-[#4A4A4A]">{dialog.message}</p>
        </div>
        {dialog.inputConfig && (
          <label className="block space-y-1 text-xs font-semibold text-[#333333]">
            <span>{dialog.inputConfig.label}</span>
            <input
              type="text"
              value={inputValue}
              disabled={isBusy}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={dialog.inputConfig.placeholder}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm font-normal outline-none focus:border-[#034EA2] disabled:bg-neutral-100"
            />
          </label>
        )}
        {inlineError && (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{inlineError}</p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-100 pt-3">
          {dialog.cancelLabel && (
            <button
              type="button"
              data-autofocus={dialog.tone === 'danger' ? 'true' : undefined}
              disabled={isBusy}
              onClick={handleClose}
              className="rounded border border-neutral-300 px-4 py-2 text-xs font-bold text-[#4A4A4A] transition-colors hover:bg-neutral-50 disabled:opacity-50"
            >
              {dialog.cancelLabel}
            </button>
          )}
          {dialog.secondaryLabel && dialog.onSecondary && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void runAction('secondary')}
              className="inline-flex items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50"
            >
              {submitting === 'secondary' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {dialog.secondaryLabel}
            </button>
          )}
          <button
            type="button"
            disabled={isBusy || inputTooShort}
            onClick={() => void runAction('confirm')}
            className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${CONFIRM_BTN[dialog.tone]}`}
          >
            {submitting === 'confirm' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {dialog.confirmLabel || 'Đã hiểu'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
