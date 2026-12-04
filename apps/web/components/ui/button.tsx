import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'default' | 'secondary' | 'ghost' | 'danger' | 'warn';

const VARIANTS: Record<Variant, string> = {
  default: 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container',
  secondary: 'border border-outline-variant bg-surface-high text-foreground hover:bg-surface-highest',
  ghost: 'border border-outline-variant bg-transparent text-muted-foreground hover:bg-surface-low hover:text-foreground',
  danger: 'bg-danger text-on-danger hover:brightness-110',
  warn: 'bg-warn text-on-warn hover:brightness-110',
};

export function Button({
  variant = 'default',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-gutter-sm rounded-full px-5 py-2.5 font-label text-label-lg transition-all duration-[120ms] active:scale-[0.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
