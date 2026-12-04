'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageShell, PageHeader, ProgressDots } from '@/components/PageShell';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

const SKILLS = [
  { key: 'reading', zh: '阅读', icon: 'menu_book' },
  { key: 'listening', zh: '听力', icon: 'headphones' },
  { key: 'speaking', zh: '口语', icon: 'record_voice_over' },
  { key: 'vocabulary', zh: '词汇', icon: 'dictionary' },
  { key: 'grammar', zh: '语法', icon: 'spellcheck' },
] as const;

interface Status {
  bands: Record<string, string>;
  progress?: Record<string, number>;
  lastSession?: { id: string; module: string; title: string } | null;
  placed: boolean;
  suggestRecalibration?: boolean;
  dueVocab: number;
  dueGrammar: number;
  learningWords: number;
  masteredWords: number;
  llmConfigured: boolean;
}

const MODULES = [
  {
    href: '/article',
    tag: 'A · News & Articles',
    title: 'Article',
    desc: 'RSS 热点按你的等级改写，配生词高亮与理解题。',
    icon: 'article',
  },
  {
    href: '/basic',
    tag: 'B · Words & Grammar',
    title: 'Basic',
    desc: 'FSRS 间隔复习词汇，配针对弱项的语法练测。',
    icon: 'style',
  },
  {
    href: '/coach',
    tag: 'C · Voice Coaching',
    title: 'Coach',
    desc: '按等级匹配场景对话，轻纠错，语音可选。',
    icon: 'chat_bubble',
  },
  {
    href: '/placement',
    tag: 'Recommended First Step',
    title: 'Placement Test',
    desc: '8 题自适应，校准五维 CEFR 基线。',
    icon: 'tune',
    warn: true,
  },
];

export default function Home() {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    fetch('/api/learner')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  return (
    <PageShell>
      <PageHeader
        title="仪表盘"
        description="模型可替换，学习状态持久留存。"
        badges={status && (
          <>
            <Badge>
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              学习中 {status.learningWords} · 已掌握 {status.masteredWords}
            </Badge>
            {!status.placed && (
              <Link
                href="/placement"
                className="inline-flex items-center gap-gutter-xs rounded-full bg-warn-container px-3 py-1.5 font-label text-label-md text-on-warn-container transition-opacity hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">bolt</span>
                未定级 · 去做定级测试
              </Link>
            )}
          </>
        )}
      />

      {status && !status.llmConfigured && (
        <div role="region" aria-label="模型配置提示" className="flex flex-col gap-gutter-md rounded-md border border-warn/50 bg-warn-container/30 p-gutter-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-gutter-md">
            <span className="material-symbols-outlined mt-0.5 shrink-0 text-title-lg text-warn" aria-hidden="true">warning</span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-display text-title-md text-foreground">模型未配置</h2>
              <p className="text-body-md text-muted-foreground">
                复制 <code className="font-mono text-mono-sm text-warn">.env.example</code> 为{' '}
                <code className="font-mono text-mono-sm text-warn">.env</code>，填入 API key 后重启 dev。
              </p>
            </div>
          </div>
          <Link
            href="/settings"
            className="inline-flex shrink-0 items-center justify-center gap-gutter-xs rounded-full bg-warn px-5 py-2.5 font-label text-label-lg text-on-warn transition-opacity hover:opacity-90"
          >
            测试连接
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      )}

      {status?.suggestRecalibration && (
        <div className="rounded-md border border-primary/40 bg-primary-container/20 p-gutter-md text-body-md text-muted-foreground">
          最近练测表现与当前等级略有出入，
          <Link href="/placement" className="text-primary underline"> 可以重新校准</Link>（不影响使用，成绩不显示）。
        </div>
      )}

      {status === null ? (
        <div className="grid gap-gutter-md">
          <div className="skeleton h-56 w-full" />
          <div className="grid gap-gutter-md sm:grid-cols-2">
            <div className="skeleton h-28 w-full" />
            <div className="skeleton h-28 w-full" />
          </div>
        </div>
      ) : (
        <>
          {/* Metro Bento Row 1：8 列五维等级 + 4 列行动栈 */}
          <section aria-label="等级与今日行动" className="grid grid-cols-1 gap-gutter-md lg:grid-cols-12">
            <article className="flex flex-col justify-between gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-lg lg:col-span-8">
              <header className="flex flex-wrap items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-display text-title-lg text-foreground">当前 CEFR 等级</h2>
                  <p className="text-body-sm text-muted-foreground">
                    圆点表示带内进度 —— 填满 5 点即可升入下一等级
                  </p>
                </div>
                <span className="rounded-full bg-surface-high px-3 py-1 font-mono text-mono-sm text-muted-foreground">
                  5-Skill Profile
                </span>
              </header>
              <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-5">
                {SKILLS.map((s) => (
                  <div
                    key={s.key}
                    className="flex cursor-default flex-col items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md text-center transition-colors duration-[120ms] hover:border-primary hover:bg-surface-high"
                  >
                    <span className="material-symbols-outlined text-title-lg text-muted-foreground" aria-hidden="true">{s.icon}</span>
                    <h3 className="font-label text-label-md text-muted-foreground">{s.zh}</h3>
                    <p className="font-display text-headline-md text-primary tabular-nums">
                      {status.bands[s.key] ?? '-'}
                    </p>
                    <ProgressDots
                      value={status.progress?.[s.key] ?? 0}
                      label={`${s.zh}带内进度`}
                    />
                  </div>
                ))}
              </div>
            </article>

            <div className="flex flex-col gap-gutter-md lg:col-span-4">
              <article className="flex flex-1 flex-col justify-between gap-gutter-md rounded-lg border border-primary/40 bg-card p-gutter-lg">
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-display text-title-lg text-foreground">今日复习</h2>
                    <p className="font-mono text-mono-sm text-muted-foreground tabular-nums">
                      词汇 {status.dueVocab} · 语法 {status.dueGrammar}
                    </p>
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-secondary-container text-on-secondary-container">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">style</span>
                  </span>
                </header>
                <footer className="flex items-center justify-between gap-gutter-sm">
                  <span className="text-body-sm text-muted-foreground">FSRS 间隔队列</span>
                  <Link href="/basic" className="inline-flex items-center gap-gutter-xs rounded-full bg-primary px-5 py-2.5 font-label text-label-lg text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container">
                    开始
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
                  </Link>
                </footer>
              </article>

              <article className="flex flex-1 flex-col justify-between gap-gutter-md rounded-lg border border-outline-variant bg-card p-gutter-lg">
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex min-w-0 flex-col gap-gutter-xs">
                    <h2 className="font-display text-title-lg text-foreground">
                      {status.lastSession?.module === 'coach' ? '继续练习' : '开始对话'}
                    </h2>
                    <p className="truncate text-body-sm text-muted-foreground">
                      {status.lastSession?.module === 'coach'
                        ? `上次：${status.lastSession.title || '教练对话'}`
                        : '场景自选，按等级匹配对话'}
                    </p>
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-high text-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">chat_bubble</span>
                  </span>
                </header>
                <footer className="flex items-center justify-between gap-gutter-sm">
                  <span className="text-body-sm text-muted-foreground">AI 教练待命</span>
                  <Link
                    href={status.lastSession?.module === 'coach' ? `/coach?resume=${status.lastSession.id}` : '/coach'}
                    className="inline-flex items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-high px-5 py-2.5 font-label text-label-lg text-foreground transition-colors hover:bg-surface-highest"
                  >
                    进入
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
                  </Link>
                </footer>
              </article>
            </div>
          </section>

          {/* Metro Bento Row 2：2×2 学习模块 */}
          <section aria-label="学习模块" className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
            {MODULES.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className={cn(
                  'group flex flex-col justify-between gap-gutter-lg rounded-lg border border-outline-variant bg-surface-low p-gutter-xl transition-colors duration-[120ms] hover:border-primary hover:bg-surface-high',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                )}
              >
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className={cn('font-label text-label-md', m.warn ? 'text-warn' : 'text-primary')}>{m.tag}</span>
                    <h2 className="font-display text-headline-md text-foreground">{m.title}</h2>
                  </div>
                  <span className="material-symbols-outlined text-title-lg text-outline transition-colors group-hover:text-primary" aria-hidden="true">arrow_forward</span>
                </header>
                <p className="max-w-prose text-pretty text-body-sm text-muted-foreground">{m.desc}</p>
              </Link>
            ))}
          </section>
        </>
      )}
    </PageShell>
  );
}
