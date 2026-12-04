'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PageShell, ProgressDots } from '@/components/PageShell';
import { Button } from '@/components/ui/button';

interface Item {
  prompt: string;
  options: string[];
  kind: string;
}
interface Bands {
  [skill: string]: string;
}
interface Basis {
  [skill: string]: 'measured' | 'provisional';
}

const SKILL_ZH: Record<string, string> = {
  reading: '阅读', listening: '听力', speaking: '口语', vocabulary: '词汇', grammar: '语法',
};
const TOTAL_QUESTIONS = 8;

export default function PlacementPage() {
  const [runId, setRunId] = useState<string | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [progress, setProgress] = useState(0);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [finished, setFinished] = useState<Bands | null>(null);
  const [basis, setBasis] = useState<Basis | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setFinished(null);
    const res = await fetch('/api/placement', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'start' }),
    });
    const data = await res.json();
    setBusy(false);
    setRunId(data.runId);
    setItem(data.item);
    setProgress(0);
    setFeedback(null);
  }

  async function answer(chosen: number) {
    if (!runId || busy) return;
    setBusy(true);
    const res = await fetch('/api/placement', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'answer', runId, chosen }),
    });
    const data = await res.json();
    if (data.finished) {
      setBusy(false);
      setFeedback(null);
      setFinished(data.bands);
      setBasis(data.basis ?? null);
      setItem(null);
    } else {
      // 本题先保留 800ms 展示正误反馈，再切下一题（反馈不串题）
      setFeedback(data.correct);
      setTimeout(() => {
        setItem(data.item);
        setProgress(data.progress);
        setFeedback(null);
        setBusy(false);
      }, 800);
    }
  }

  return (
    <PageShell className="max-w-4xl">
      <header className="flex items-center justify-between gap-gutter-md">
        <Link href="/" className="inline-flex items-center gap-gutter-xs font-label text-label-md text-muted-foreground transition-colors hover:text-foreground">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          返回仪表盘
        </Link>
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-on-primary">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">diamond</span>
          </span>
          <span className="font-display text-title-lg text-foreground">定级测试</span>
          {item && <span className="font-mono text-mono-sm text-muted-foreground">第 {progress + 1} / {TOTAL_QUESTIONS} 题</span>}
        </div>
      </header>

      {!runId && !finished && (
        <section className="flex flex-col gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-headline-md text-foreground">校准你的五维基线</h1>
            <p className="max-w-2xl text-body-lg text-muted-foreground">
              约 8 题自适应选择题（词汇填空 + 结构识别），答对升难度、答错降难度。听力与口语会在后续使用中自动校准。
            </p>
          </div>
          <div className="flex gap-gutter-xs" aria-label={`进度 0/${TOTAL_QUESTIONS}`}>
            {Array.from({ length: TOTAL_QUESTIONS }).map((_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full bg-surface-highest" />
            ))}
          </div>
          <Button onClick={start} disabled={busy} className="self-start px-6">
            {busy ? '加载中…' : '开始测试'}
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
          </Button>
        </section>
      )}

      {item && (
        <section className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-primary">
              {item.kind === 'cloze' ? '词汇填空' : '结构识别'} · 自适应等级
            </span>
            <span className="text-body-sm text-muted-foreground">答题结果用于校准五维 CEFR 基线</span>
          </div>
          <div className="flex gap-gutter-xs" aria-label={`进度 ${progress + 1}/${TOTAL_QUESTIONS}`}>
            {Array.from({ length: TOTAL_QUESTIONS }).map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= progress ? 'bg-primary' : 'bg-surface-highest'}`} />
            ))}
          </div>

          <article className="flex flex-col gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <div className="rounded-md border border-outline-variant bg-surface p-gutter-lg font-display text-title-md text-foreground">
              {item.prompt}
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {item.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => answer(i)}
                  disabled={busy}
                  className="flex w-full items-center gap-gutter-md rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-left text-body-md text-foreground transition-colors hover:border-primary hover:bg-surface-high disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-outline-variant font-mono text-mono-sm text-muted-foreground">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </button>
              ))}
            </div>
            {feedback !== null && (
              <div className={`text-body-md ${feedback ? 'text-primary' : 'text-danger'}`}>
                {feedback ? '✓ 正确' : '✗ 不对'} —— 正在进入下一题…
              </div>
            )}
          </article>

          <section aria-label="五维状态" className="grid grid-cols-5 gap-gutter-sm">
            {Object.keys(SKILL_ZH).map((skill) => (
              <div key={skill} className="flex flex-col items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-sm text-center">
                <span className="font-label text-label-sm text-muted-foreground">{SKILL_ZH[skill]}</span>
                <span className="font-mono text-mono-sm text-primary">
                  {skill === 'reading' || skill === 'vocabulary' ? 'Active' : 'Queued'}
                </span>
              </div>
            ))}
          </section>
        </section>
      )}

      {finished && (
        <section className="flex flex-col gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-xl">
          <h1 className="font-display text-headline-md text-foreground">定级完成</h1>
          <p className="text-body-md text-muted-foreground">结果会随使用自动校准，无需焦虑。</p>
          <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-5">
            {Object.entries(finished).map(([skill, cefr]) => (
              <div key={skill} className="flex flex-col gap-gutter-xs rounded-md border border-outline-variant bg-surface p-gutter-md text-center">
                <div className="font-label text-label-md text-muted-foreground">{SKILL_ZH[skill] ?? skill}</div>
                <div className="font-display text-headline-md text-primary tabular-nums">{cefr}</div>
                <span className="font-label text-label-sm text-muted-foreground">
                  {basis?.[skill] === 'provisional' ? '◌ 初估' : '● 实测'}
                </span>
                <ProgressDots value={0.5} />
              </div>
            ))}
          </div>
          <p className="text-body-sm text-muted-foreground">
            听力/口语为锚定初估，会在对话与阅读中自动校准。文字定级范围为 A1–B2，C1/C2 需随使用校准。
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            <Link href="/article"><Button>去读文章 <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span></Button></Link>
            <Link href="/coach"><Button variant="secondary">去对话</Button></Link>
          </div>
        </section>
      )}
    </PageShell>
  );
}
