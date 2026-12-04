'use client';

import { useEffect, useRef, useState } from 'react';
import { PageShell, PageHeader } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ArticleData {
  id: string;
  title: string;
  body: string;
  cefr: string;
  newWords: Array<{ word: string; cefr: string }>;
  grammarPoints: Array<{ id: string; name: string; zh: string }>;
  quiz: Array<{ q: string; options: string[]; answerIndex: number }>;
  sources: Array<{ title: string; url: string }>;
  flaggedSnippets: string[];
}

export default function ArticlePage() {
  const [topic, setTopic] = useState('');
  const [freshness, setFreshness] = useState<'day' | 'week'>('week');
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [score, setScore] = useState<{ total: number; correctCount: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'idle' | 'search' | 'compose'>('idle');
  const [stageInfo, setStageInfo] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  function cancel() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setStage('idle');
    setStageInfo(null);
  }

  useEffect(() => {
    if (stage === 'idle') return;
    setElapsed(0);
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [stage]);

  async function generate() {
    if (!topic.trim() || busy) return;
    setBusy(true);
    setError(null);
    setArticle(null);
    setScore(null);
    setAnswers([]);
    const controller = new AbortController();
    abortRef.current = controller;
    const signal = controller.signal;

    // 第一段：抓热点（秒级）
    setStage('search');
    try {
      const r1 = await fetch('/api/article', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'search', topic, freshness }),
        signal,
      });
      const d1 = await r1.json();
      if (!r1.ok) {
        setBusy(false);
        setStage('idle');
        setError(d1.error ?? '抓取热点失败');
        return;
      }
      setStageInfo(`已抓取 ${d1.sources.length} 条热点信号（过滤 ${d1.flaggedSnippets.length} 条可疑内容）`);

      // 第二段：LLM 生成（较慢）
      setStage('compose');
      const r2 = await fetch('/api/article', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'compose', topic, sources: d1.sources }),
        signal,
      });
      const d2 = await r2.json();
      setBusy(false);
      setStage('idle');
      setStageInfo(null);
      if (!r2.ok) {
        setError(d2.error ?? '生成失败');
        return;
      }
      setArticle(d2);
      setAnswers(new Array(d2.quiz.length).fill(-1));
    } catch (err) {
      if ((err as Error).name === 'AbortError') return; // 用户取消，静默
      setBusy(false);
      setStage('idle');
      setError((err as Error).message.slice(0, 120));
    } finally {
      abortRef.current = null;
    }
  }

  async function submitQuiz() {
    if (!article || busy) return;
    setBusy(true);
    const res = await fetch('/api/article', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'answer', articleId: article.id, answers }),
    });
    const data = await res.json();
    setBusy(false);
    setScore(data);
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="A · News & Articles"
        title="分级文章"
        description="把实时 RSS 话题改写成与你等级匹配的文章，附生词高亮与理解题。"
        badges={
          <Badge>
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            阅读等级 · RSS 信号
          </Badge>
        }
      />

      <section className="flex flex-col gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-xl">
        <form
          className="flex flex-col items-stretch gap-gutter-md sm:flex-row sm:items-center"
          onSubmit={(e) => { e.preventDefault(); void generate(); }}
        >
          <label htmlFor="article-topic" className="font-label text-label-lg text-foreground">话题</label>
          <input
            id="article-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && generate()}
            placeholder="多个话题用逗号、顿号、斜杠分隔；关键词内用空格。如：ai、politics"
            className="flex-1 rounded-md border border-outline-variant bg-surface-lowest px-gutter-md py-3 font-body text-body-md text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
          />
          <Button type="submit" disabled={busy} className="shrink-0 px-6 py-3">
            {busy ? '生成中…' : '生成'}
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
          </Button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-outline-variant pt-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="text-body-sm text-muted-foreground">新闻时间窗：</span>
            {([['day', '最近 24 小时'], ['week', '最近一周']] as const).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setFreshness(v)}
                className={`rounded-full px-4 py-1.5 font-label text-label-md transition-colors ${
                  freshness === v
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant bg-surface text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-body-sm text-muted-foreground">RSS 信号源按你的阅读等级匹配</span>
        </div>
      </section>

      {error && <div className="rounded-md border border-danger/40 bg-danger-container/20 p-gutter-md text-body-md text-danger">{error}</div>}

      {stage !== 'idle' && (
        <section className="flex items-center gap-gutter-md rounded-md border border-outline-variant bg-card p-gutter-md">
          <span className="inline-block h-3.5 w-3.5 animate-slow-spin rounded-full border-2 border-primary border-t-transparent" />
          <div className="flex-1 text-body-md">
            {stage === 'search' ? '正在抓取热点信号…' : '正在按你的等级生成文章…（一般 30~120 秒）'}
            <span className="ml-2 font-mono text-mono-sm text-muted-foreground">{elapsed}s</span>
          </div>
          <Button variant="ghost" onClick={cancel} className="px-4 py-1.5 text-label-md">取消</Button>
        </section>
      )}
      {stageInfo && stage === 'idle' && !article && (
        <div className="text-body-md text-muted-foreground">{stageInfo}</div>
      )}

      {article && (
        <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 lg:items-start">
          <article className="rounded-lg border border-outline-variant bg-card p-gutter-xl lg:col-span-8">
            <header className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-md text-primary">{article.cefr} Reading</span>
                <span className="text-body-sm text-muted-foreground">·</span>
                <span className="text-body-sm text-muted-foreground">RSS 信号：话题聚合</span>
                <span className="ml-auto font-mono text-mono-sm text-muted-foreground">3 min read</span>
              </div>
              <h2 className="font-display text-headline-md text-foreground text-balance">{article.title}</h2>
            </header>
            <p className="mt-gutter-md max-w-prose whitespace-pre-wrap text-pretty text-body-lg leading-8 text-foreground">{article.body}</p>

            {article.sources.length > 0 && (
              <div className="mt-gutter-lg border-t border-outline-variant pt-gutter-md text-body-sm text-muted-foreground">
                话题信号源：
                {article.sources.map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="mr-3 text-primary underline">
                    {s.title.slice(0, 40)}
                  </a>
                ))}
              </div>
            )}
          </article>

          <div className="flex flex-col gap-gutter-lg lg:col-span-4">
            {article.newWords.length > 0 && (
              <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
                <h2 className="font-display text-title-lg text-foreground">目标词汇</h2>
                <p className="mt-1 text-body-sm text-muted-foreground">已自动加入 Basic 复习队列（FSRS）</p>
                <ul className="mt-gutter-md flex flex-col gap-gutter-sm">
                  {article.newWords.map((w) => (
                    <li key={w.word} className="rounded-md border border-outline-variant bg-surface p-gutter-md">
                      <div className="flex items-baseline justify-between gap-gutter-sm">
                        <span className="font-display text-title-md text-foreground">{w.word}</span>
                        <span className="font-mono text-mono-sm text-muted-foreground">{w.cefr}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {article.grammarPoints.length > 0 && (
              <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
                <h2 className="font-display text-title-lg text-foreground">语法点</h2>
                <p className="mt-1 text-body-sm text-muted-foreground">可在 Basic 中练测</p>
                <div className="mt-gutter-md flex flex-wrap gap-gutter-sm">
                  {article.grammarPoints.map((g) => (
                    <Badge key={g.id}>{g.name} · {g.zh}</Badge>
                  ))}
                </div>
              </section>
            )}

            {article.quiz.length > 0 && (
              <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-title-lg text-foreground">理解题</h2>
                  <span className="font-mono text-mono-sm text-muted-foreground">{answers.filter((a) => a >= 0).length} / {article.quiz.length}</span>
                </div>
                <div className="mt-gutter-md flex flex-col gap-gutter-lg">
                  {article.quiz.map((q, qi) => (
                    <div key={qi}>
                      <div className="text-body-md text-foreground">{qi + 1}. {q.q}</div>
                      <div className="mt-gutter-sm grid gap-gutter-sm">
                        {q.options.map((opt, oi) => (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                            className={`rounded-md border px-gutter-md py-2.5 text-left text-body-md transition-colors ${
                              answers[qi] === oi
                                ? 'border-primary bg-primary-container text-on-primary-container'
                                : 'border-outline-variant bg-surface text-foreground hover:border-primary'
                            }`}
                          >
                            {String.fromCharCode(65 + oi)}. {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <Button onClick={submitQuiz} disabled={busy || answers.some((a) => a < 0)} className="mt-gutter-lg w-full">
                  提交答案
                </Button>
                {score && (
                  <div className={`mt-gutter-md text-body-md ${score.correctCount === score.total ? 'text-primary' : ''}`}>
                    答对 {score.correctCount}/{score.total} —— 等级已自动校准
                  </div>
                )}
              </section>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
