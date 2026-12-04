import { cn } from '@/lib/cn';
import type { HTMLAttributes } from 'react';

/** 设计稿 badge-status：胶囊 + 小圆点 + tabular-nums */
export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface px-3 py-1.5 font-label text-label-md text-muted-foreground tabular-nums',
        className,
      )}
      {...props}
    />
  );
}
