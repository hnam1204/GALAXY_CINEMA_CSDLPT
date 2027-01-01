import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function AdminTableShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`adm-surface overflow-x-auto rounded-xl border ${className}`}>
      {children}
    </div>
  );
}

export function AdminEmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="adm-surface flex flex-col items-center justify-center gap-2 rounded-xl border px-6 py-10 text-center">
      <div className="adm-subtle flex h-10 w-10 items-center justify-center rounded-full border">
        <Inbox className="adm-muted h-5 w-5" />
      </div>
      <p className="adm-muted text-xs font-semibold">{message}</p>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export const ADM_THEAD_CLS = 'adm-subtle adm-muted adm-border border-b text-[11px] font-semibold uppercase tracking-wider';
export const ADM_TBODY_CLS = 'divide-y divide-[var(--adm-border-subtle)]';
