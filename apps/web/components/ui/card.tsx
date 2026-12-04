import { cn } from '@/lib/cn';
import type { HTMLAttributes } from 'react';

/** 设计稿 card-elevated：surface-container-low + outline-variant，大圆角与内边距 */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-lg border border-outline-variant bg-card p-gutter-lg', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('mb-gutter-md font-display text-title-lg text-foreground', className)} {...props} />;
}
