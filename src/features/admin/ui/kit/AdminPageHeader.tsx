import type { ReactNode } from 'react';

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({ title, description, badge, actions }: AdminPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="h-5 w-1 shrink-0 rounded-full bg-[#034EA2]" aria-hidden="true" />
          <h1 className="text-lg font-extrabold tracking-tight uppercase">{title}</h1>
          {badge && (
            <span className="adm-subtle rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="adm-muted pl-3.5 text-xs font-medium">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
