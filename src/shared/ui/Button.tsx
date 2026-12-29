import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'coral' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'primary' && 'bg-[#f58020] text-white hover:bg-[#e06d10]',
        variant === 'coral' && 'bg-[#f26b38] text-white hover:bg-[#df5926]',
        variant === 'outline' &&
          'border border-[#fb9440] text-[#f26b38] bg-white hover:bg-[#f26b38] hover:text-white',
        variant === 'ghost' && 'text-[#4a4a4a] hover:text-[#f58020] hover:bg-neutral-100',
        size === 'sm' && 'px-3 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2 text-sm',
        size === 'lg' && 'px-6 py-2.5 text-base',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
