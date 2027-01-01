import type { ReactNode } from 'react';

interface AdminFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

export function AdminField({ label, htmlFor, required, hint, error, className = '', children }: AdminFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="block text-xs font-bold">
        {label}
        {required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p className="adm-muted text-[11px]">{hint}</p>}
      {error && <p className="text-[11px] font-semibold text-red-500">{error}</p>}
    </div>
  );
}
