import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** 设计稿统一页面骨架：sticky nav 之下 max-w-7xl / px-page-margin / py-section。
    compact=true 用于 Coach 这类需要占满视口的页面。 */
export function PageShell({
  children,
  className,
  compact = false,
}: {
  children: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <main
      className={cn(
        'mx-auto flex w-full max-w-7xl flex-col gap-gutter-xl px-page-margin py-section',
        compact ? 'min-h-[calc(100dvh-64px)]' : '',
        className,
      )}
    >
      {children}
    </main>
  );
}

/** 页头：eyebrow（模块编号）+ h1 + 描述 + 右侧徽章槽 */
export function PageHeader({
  eyebrow,
  title,
  description,
  badges,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  badges?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-gutter-md md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-gutter-xs">
        {eyebrow && (
          <span className="font-label text-label-md text-primary">{eyebrow}</span>
        )}
        <h1 className="font-display text-headline-md text-foreground text-balance sm:text-headline">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-pretty text-body-lg text-muted-foreground">{description}</p>
        )}
      </div>
      {badges && <div className="flex flex-wrap items-center gap-gutter-sm">{badges}</div>}
    </section>
  );
}

/** 横向 marker 点阵：带内进度（不暴露 θ） */
export function ProgressDots({
  value,
  count = 5,
  label,
}: {
  value: number;
  count?: number;
  label?: string;
}) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * count);
  return (
    <div className="flex items-center gap-1.5" aria-label={label ?? `进度 ${filled}/${count}`}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={cn(
            'h-2 w-2 rounded-full',
            i < filled ? 'bg-primary' : 'bg-surface-highest',
          )}
        />
      ))}
    </div>
  );
}
