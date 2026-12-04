'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import VoicePanel from './VoicePanel';
import { PageShell, PageHeader } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Correction {
  wrong: string;
  fix: string;
  note?: string;
}

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  corrections?: Correction[];
}

interface Scenario {
  title: string;
  persona: string;
  goal: string;
  targetWords: string[];
}

const SUGGESTED = ['机场值机', '求职面试', '点咖啡', '聊 AI 新闻'];

const FEATURES = [
  { icon: 'tune', title: '等级匹配', desc: '对话难度跟随你持续的口语与词汇等级动态调整。' },
  { icon: 'edit_note', title: '轻纠错', desc: '自然的措辞建议就地出现，不打断对话节奏。' },
  { icon: 'mic', title: '语音可选', desc: '随时在打字与口语练习之间切换，每一轮都自由。' },
];

/** 纠错折叠：默认只显示条数，点开再展开 */
function Corrections({ items }: { items: Correction[] }) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  return (
    <div className="mt-2 border-t border-dashed border-outline-variant pt-2 text-body-sm text-muted-foreground">
      {!open ? (
        <button onClick={() => setOpen(true)} className="cursor-pointer hover:text-foreground">
          💡 {items.length} 处纠错建议 ▾
        </button>
      ) : (
        <>
          <button onClick={() => setOpen(false)} className="mb-1.5 cursor-pointer hover:text-foreground">
            💡 纠错建议 ▴
          </button>
          {items.map((c, j) => (
            <div key={j}>
              {c.wrong} → <span className="text-primary">{c.fix}</span>
              {c.note ? ` (${c.note})` : ''}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export default function CoachPage() {
  const [interest, setInterest] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  // 新消息/流式增量时自动滚到底部
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // ?resume=<sessionId>：从仪表盘「继续练习」恢复历史会话
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('resume');
    if (!id) return;
    fetch(`/api/coach?resume=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not found'))))
      .then((data: { sessionId: string; scenario: Scenario; messages: Msg[] }) => {
        setSessionId(data.sessionId);
        setScenario(data.scenario);
        setMessages(
          data.messages.length > 0
            ? data.messages
            : [{ role: 'assistant', text: `场景已就绪：${data.scenario.title}。${data.scenario.goal} Let's begin!` }],
        );
      })
      .catch(() => setWarning('恢复会话失败：会话不存在或已损坏。'));
  }, []);

  const endSession = useCallback(() => {
    if (sessionId) {
      void fetch('/api/coach', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'end', sessionId }),
      });
    }
    setSessionId(null);
    setScenario(null);
    setMessages([]);
    setWarning(null);
  }, [sessionId]);

  async function start() {
    if (!interest.trim() || busy) return;
    setBusy(true);
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'scenario', interest }),
    });
    const data = await res.json();
    setBusy(false);
    setSessionId(data.sessionId);
    setScenario(data.scenario);
    if (data.source === 'fallback') {
      setWarning('⚠️ LLM 调用失败，当前是兜底场景（无模型参与）。请到 设置与状态 页测试连接，检查 .env 与 dev 重启。');
    } else {
      setWarning(null);
    }
    setMessages([{ role: 'assistant', text: `场景已就绪：${data.scenario.title}。${data.scenario.goal} Let's begin!` }]);
  }

  async function send() {
    if (!sessionId || !input.trim() || busy) return;
    const text = input.trim();
    setInput('');
    if (taRef.current) taRef.current.style.height = 'auto';
    setMessages((m) => [...m, { role: 'user', text }, { role: 'assistant', text: '' }]);
    setBusy(true);
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'turn', sessionId, text }),
    });
    const contentType = res.headers.get('content-type') ?? '';

    // 非 SSE：block 短路 / 错误 / 场景兜底等 JSON 响应
    if (!contentType.includes('text/event-stream')) {
      const data = await res.json();
      setBusy(false);
      if (!res.ok) {
        setMessages((m) => [...m.slice(0, -1), { role: 'assistant', text: `❌ ${data.error ?? '请求失败'}` }]);
        return;
      }
      setMessages((m) => [...m.slice(0, -1), { role: 'assistant', text: data.nudge ?? '' }]);
      return;
    }

    // SSE 流式增量渲染（finally 兜底：网络闪断/解码异常也不永久 loading）
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let reply = '';
    try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const frames = buf.split('\n\n');
      buf = frames.pop() ?? '';
      for (const frame of frames) {
        const line = frame.trim();
        if (!line.startsWith('data:')) continue;
        const ev = JSON.parse(line.slice(5).trim()) as
          | { type: 'delta'; text: string }
          | { type: 'done' }
          | { type: 'corrections'; corrections: Correction[] }
          | { type: 'error'; message: string };
        if (ev.type === 'delta') {
          reply += ev.text;
          setMessages((m) => [...m.slice(0, -1), { role: 'assistant', text: reply }]);
        } else if (ev.type === 'corrections') {
          setMessages((m) => [...m.slice(0, -1), { role: 'assistant', text: reply, corrections: ev.corrections }]);
        } else if (ev.type === 'error') {
          setMessages((m) => [...m.slice(0, -1), { role: 'assistant', text: `❌ ${ev.message}` }]);
        }
      }
    }
    } finally {
      setBusy(false);
    }
  }

  // 语音面板回调：与文本消息共用同一套 state
  const onUserText = useCallback((text: string) => {
    setMessages((m) => [...m, { role: 'user', text }, { role: 'assistant', text: '' }]);
  }, []);
  const onAssistantDelta = useCallback((delta: string | null) => {
    setMessages((m) => (delta === null ? [...m, { role: 'assistant', text: '' }] : [...m.slice(0, -1), { role: 'assistant', text: delta }]));
  }, []);
  const onAssistantFinal = useCallback((opts: { corrections?: Correction[]; error?: string; blocked?: boolean }) => {
    setMessages((m) => {
      if (opts.error) return [...m.slice(0, -1), { role: 'assistant', text: `❌ ${opts.error}` }];
      const last = m[m.length - 1];
      if (last?.role === 'assistant' && !last.text && !opts.blocked) {
        return [...m.slice(0, -1), { role: 'assistant', text: '（本轮无回复）', corrections: opts.corrections }];
      }
      return [...m.slice(0, -1), { role: 'assistant', text: last?.text ?? '', corrections: opts.corrections }];
    });
  }, []);

  return (
    <PageShell compact>
      <PageHeader
        eyebrow="C · Voice Coaching"
        title="教练对话"
        description="输入想练习的场景，例如机场值机、求职面试、点咖啡或聊 AI 新闻。"
        badges={
          <>
            <Badge>
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              口语练习 · 轻纠错
            </Badge>
            {sessionId && (
              <Button variant="ghost" onClick={endSession} className="px-4 py-1.5 text-label-md">
                结束对话
              </Button>
            )}
          </>
        }
      />

      {!sessionId && (
        <>
          <section className="flex flex-col gap-gutter-lg rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <form
              className="flex flex-col items-stretch gap-gutter-md sm:flex-row sm:items-center"
              onSubmit={(e) => { e.preventDefault(); void start(); }}
            >
              <label htmlFor="coach-scenario" className="font-label text-label-lg text-foreground">
                想练什么场景？
              </label>
              <input
                id="coach-scenario"
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                placeholder="例如：机场值机、面试、点咖啡…"
                className="flex-1 rounded-md border border-outline-variant bg-surface-lowest px-gutter-md py-3 font-body text-body-lg text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
              />
              <Button type="submit" disabled={busy} className="shrink-0 px-6 py-3">
                {busy ? '生成中…' : '生成场景'}
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
              </Button>
            </form>
            <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-outline-variant pt-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="text-body-sm text-muted-foreground">推荐：</span>
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setInterest(s)}
                    className="rounded-full border border-outline-variant bg-surface px-3.5 py-1.5 font-label text-label-md text-foreground transition-colors hover:border-primary"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span className="text-body-sm text-muted-foreground">语音输入可在会话中开启</span>
            </div>
          </section>

          <section aria-label="教练特性" className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="flex flex-col justify-between gap-gutter-md rounded-lg border border-outline-variant bg-surface-low p-gutter-lg">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-display text-title-lg text-foreground">{f.title}</h2>
                  <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">{f.icon}</span>
                </header>
                <p className="text-body-sm text-muted-foreground">{f.desc}</p>
              </article>
            ))}
          </section>
        </>
      )}

      {scenario && (
        <section className="shrink-0 rounded-lg border border-outline-variant bg-card p-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
            <div>
              <div className="font-display text-title-md text-foreground">{scenario.title}</div>
              <div className="mt-1 text-body-md text-muted-foreground">{scenario.persona}</div>
              <div className="mt-1 text-body-md text-muted-foreground">目标：{scenario.goal}</div>
            </div>
            <span className="rounded-full bg-surface-high px-3 py-1 font-mono text-mono-sm text-muted-foreground">Session Active</span>
          </div>
          {scenario.targetWords.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-body-sm text-muted-foreground">目标词：</span>
              {scenario.targetWords.map((w) => (
                <span key={w} className="rounded-full border border-outline-variant bg-surface px-2.5 py-0.5 text-label-sm">{w}</span>
              ))}
            </div>
          )}
        </section>
      )}

      {warning && (
        <div className="shrink-0 rounded-md border border-warn/50 bg-warn-container/30 p-gutter-md text-body-md">{warning}</div>
      )}

      {sessionId && (
        <>
          <VoicePanel slim sessionId={sessionId} onUserText={onUserText} onAssistantDelta={onAssistantDelta} onAssistantFinal={onAssistantFinal} />

          <div ref={scrollRef} className="grid min-h-0 flex-1 content-start gap-gutter-md overflow-y-auto rounded-lg border border-outline-variant bg-surface-lowest/60 p-gutter-md">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-md px-gutter-md py-2.5 text-body-md whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-auto border border-primary/40 bg-primary-container text-on-primary-container'
                    : 'border border-outline-variant bg-card text-foreground'
                }`}
              >
                <div>{m.text}</div>
                {m.corrections && <Corrections items={m.corrections} />}
              </div>
            ))}
          </div>

          <div className="flex shrink-0 items-end gap-gutter-sm">
            <textarea
              ref={taRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              placeholder={busy ? '教练思考中…' : '用英语说点什么…（Enter 发送 / Shift+Enter 换行）'}
              className="flex-1 resize-none rounded-md border border-outline-variant bg-surface-lowest px-gutter-md py-2.5 font-body text-body-md text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            <Button onClick={send} disabled={busy} className="px-6">{busy ? '…' : '发送'}</Button>
          </div>
        </>
      )}
    </PageShell>
  );
}
