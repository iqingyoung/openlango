'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/', label: '仪表盘', short: '盘', icon: 'space_dashboard' },
  { href: '/coach', label: '教练对话', short: '对话', icon: 'chat_bubble' },
  { href: '/article', label: '分级文章', short: '文章', icon: 'article' },
  { href: '/basic', label: '词法复习', short: '复习', icon: 'style' },
  { href: '/placement', label: '定级测试', short: '定级', icon: 'tune' },
  { href: '/settings', label: '设置与状态', short: '设置', icon: 'settings' },
];

export function TopNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface-lowest/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-lg px-page-margin">
        <Link href="/" className="inline-flex items-center gap-gutter-sm rounded-sm focus-visible:outline-2 focus-visible:outline-primary">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-on-primary">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">diamond</span>
          </span>
          <span className="hidden font-display text-title-lg text-foreground sm:inline">OpenLango</span>
        </Link>
        <nav aria-label="主导航" className="flex items-center gap-gutter-xs overflow-x-auto">
          {LINKS.map((l) => {
            const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 font-label text-label-md transition-colors duration-[120ms] sm:px-4 sm:text-label-lg',
                  active
                    ? 'bg-surface-high text-primary'
                    : 'text-muted-foreground hover:bg-surface-low hover:text-foreground',
                )}
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{l.icon}</span>
                <span className="hidden lg:inline">{l.label}</span>
                <span className="lg:hidden">{l.short}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
