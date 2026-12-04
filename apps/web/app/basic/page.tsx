'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PageShell, PageHeader } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface VocabCard {
  id: string;
  word: string;
  cefr: string | null;
}
interface GrammarDrill {
  id: string;
  grammarId: string;
  name: string;
  zh: string;
  nonce: number;
  prompt: string;
  options: string[];
  kind: string;
}

const RATING_LABEL: Record<number, string> = { 1: '忘了', 2: '很难', 3: '记得', 4: '轻松' };
const RATING_COLOR: Record<number, string> = {
  1: 'text-danger', 2: 'text-warn', 3: 'text-primary', 4: 'text-sky-400',
};

export default function BasicPage() {
  const [dueVocab, setDueVocab] = useState<VocabCard[]>([]);
  const [dueGrammar, setDueGrammar] = useState<GrammarDrill[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [grammarFeedback, setGrammarFeedback] = useState<Record<string, { correct: boolean; answer: string }>>({});
  const [busyVocab, setBusyVocab] = useState<Set<string>>(new Set());
  const [busyGrammar, setBusyGrammar] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const res = await fetch('/api/basic');
    const data = await res.json();
    setDueVocab(data.dueVocab ?? []);
    setDueGrammar(data.dueGrammar ?? []);
    setGrammarFeedback({});
    setBusyVocab(new Set());
    setBusyGrammar(new Set());
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function reviewVocab(id: string, rating: number) {
    // 防双击：请求期间禁用该卡评分按钮，请求结束后卡片才移除
    if (busyVocab.has(id)) return;
    setBusyVocab((s) => new Set(s).add(id));
    try {
      await fetch('/api/basic', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'vocab', id, rating }),
      });
    } finally {
      setDueVocab((v) => v.filter((c) => c.id !== id));
      setBusyVocab((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }

  async function answerGrammar(drill: GrammarDrill, chosen: number) {
    if (busyGrammar.has(drill.id) || grammarFeedback[drill.id]) return;
    setBusyGrammar((s) => new Set(s).add(drill.id));
    try {
      const res = await fetch('/api/basic', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'grammar', id: drill.id, nonce: drill.nonce, chosen }),
      });
      const data = await res.json();
      setGrammarFeedback((f) => ({ ...f, [drill.id]: { correct: data.correct, answer: data.answer } }));
    } finally {
      setBusyGrammar((s) => {
        const next = new Set(s);
        next.delete(drill.id);
        return next;
      });
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="B · Words & Grammar"
        title="词法复习"
        description="FSRS 间隔复习卡片与针对弱项的语法练测，与阅读和对话会话同步。"
        badges={
          <Badge>
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            {dueVocab.length + dueGrammar.length} 项待复习 · FSRS
          </Badge>
        }
      />

      <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-gutter-lg lg:col-span-8">
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-md text-primary">词汇卡片</span>
                <span className="text-body-sm text-muted-foreground">· 来自文章与对话</span>
              </div>
              <span className="font-mono text-mono-sm text-muted-foreground tabular-nums">{dueVocab.length} 张待复习</span>
            </header>

            {!loaded && <div className="mt-gutter-md text-body-md text-muted-foreground">加载中…</div>}
            {loaded && dueVocab.length === 0 && (
              <div className="mt-gutter-md text-body-md text-muted-foreground">
                暂无到期词汇 —— 去 <Link href="/article" className="text-primary underline">读一篇文章</Link>，新词会自动进入复习队列。
              </div>
            )}
            {dueVocab.map((card) => (
              <div key={card.id} className="mt-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                  <h2 className="font-display text-display text-foreground sm:text-headline-md">{card.word}</h2>
                  {card.cefr && <Badge>{card.cefr}</Badge>}
                </div>
                <div className="rounded-md border border-outline-variant bg-surface p-gutter-md">
                  <span className="font-label text-label-sm text-primary">按回忆程度评分，决定下次复习间隔</span>
                </div>
                <div className="grid grid-cols-4 gap-gutter-sm">
                  {[
                    { r: 1, label: '忘了', sub: '< 1m' },
                    { r: 2, label: '很难', sub: '12h' },
                    { r: 3, label: '记得', sub: '3d' },
                    { r: 4, label: '轻松', sub: '7d' },
                  ].map(({ r, label, sub }) => (
                    <button
                      key={r}
                      onClick={() => reviewVocab(card.id, r)}
                      disabled={busyVocab.has(card.id)}
                      className={`flex cursor-pointer flex-col items-center gap-gutter-xs rounded-md border px-2 py-gutter-md transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        r === 3
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface text-foreground hover:border-primary hover:bg-surface-high'
                      }`}
                    >
                      <span className="font-label text-label-lg">{label}</span>
                      <span className="font-mono text-mono-sm tabular-nums opacity-70">{sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>

          <section className="rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary">语法练测</span>
              <span className="font-mono text-mono-sm text-muted-foreground tabular-nums">{dueGrammar.length} 题</span>
            </header>
            {loaded && dueGrammar.length === 0 && (
              <div className="mt-gutter-md text-body-md text-muted-foreground">暂无到期语法点。</div>
            )}
            <div className="mt-gutter-lg flex flex-col gap-gutter-lg">
              {dueGrammar.map((d) => {
                const fb = grammarFeedback[d.id];
                return (
                  <div key={d.id}>
                    <div className="text-body-sm text-muted-foreground">
                      {d.name}（{d.zh}）· {d.kind === 'cloze' ? '选出补全句子的词' : '选出使用了该语法点的句子'}
                    </div>
                    <div className="my-gutter-md font-display text-title-md text-foreground">{d.prompt}</div>
                    <div className="grid gap-gutter-sm">
                      {d.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => !fb && answerGrammar(d, i)}
                          disabled={Boolean(fb)}
                          className={`rounded-md border px-gutter-md py-2.5 text-left text-body-md transition-colors disabled:cursor-not-allowed ${
                            fb && opt === fb.answer
                              ? 'border-primary bg-primary-container text-on-primary-container'
                              : 'border-outline-variant bg-surface text-foreground hover:border-primary'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {fb && (
                      <div className={`mt-gutter-sm text-body-md ${fb.correct ? 'text-primary' : 'text-danger'}`}>
                        {fb.correct ? '✓ 正确' : `✗ 正确答案：${fb.answer}`}（已排入下次复习）
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-gutter-lg lg:col-span-4">
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
            <h2 className="font-display text-title-lg text-foreground">会话进度</h2>
            <div className="mt-gutter-md flex items-end gap-gutter-sm">
              <span className="font-mono text-display text-primary tabular-nums">{dueVocab.length + dueGrammar.length}</span>
              <span className="pb-1 text-body-sm text-muted-foreground">项待完成</span>
            </div>
            <div className="mt-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between rounded-md bg-surface px-gutter-md py-2.5 text-body-md">
                <span>词汇</span><span className="font-mono text-mono-md tabular-nums">{dueVocab.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-surface px-gutter-md py-2.5 text-body-md">
                <span>语法</span><span className="font-mono text-mono-md tabular-nums">{dueGrammar.length}</span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
            <h2 className="font-display text-title-lg text-foreground">接下来</h2>
            <p className="mt-1 text-body-sm text-muted-foreground">来自文章与对话的保存项</p>
            {(dueVocab.length > 0 || dueGrammar.length > 0) ? (
              <Button variant="secondary" onClick={load} className="mt-gutter-md w-full">换一批 / 刷新</Button>
            ) : (
              <div className="mt-gutter-md text-body-sm text-muted-foreground">队列已清空</div>
            )}
          </section>
        </div>
      </section>
    </PageShell>
  );
}
