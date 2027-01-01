import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export type AdminModalSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<AdminModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

interface AdminModalFrameProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: AdminModalSize;
  isBusy?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

function readActiveAdminTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.querySelector('[data-admin-theme]')?.getAttribute('data-admin-theme') === 'dark' ? 'dark' : 'light';
}

export function AdminModalFrame({
  open, onClose, title, subtitle, size = 'md', isBusy = false, footer, children,
}: AdminModalFrameProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isBusy, onClose]);

  if (!open || typeof document === 'undefined') return null;
  const theme = readActiveAdminTheme();

  return createPortal(
    <div
      data-admin-theme={theme}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`adm-surface flex w-full flex-col overflow-hidden rounded-xl border shadow-2xl ${SIZE_MAP[size]}`}
      >
        <div className="adm-border flex items-start justify-between gap-4 border-b px-6 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-extrabold">{title}</h2>
            {subtitle && <p className="adm-muted mt-0.5 text-xs">{subtitle}</p>}
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Đóng"
            className="adm-row inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72dvh] space-y-4 overflow-y-auto px-6 py-5 text-xs">
          {children}
        </div>

        {footer && (
          <div className="adm-border adm-subtle flex flex-wrap items-center justify-end gap-2.5 border-t px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
