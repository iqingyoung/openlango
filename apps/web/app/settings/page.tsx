'use client';

import { useEffect, useState } from 'react';
import { PageShell, PageHeader } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Status {
  llmConfigured: boolean;
  paths?: { repoRoot: string; envFile: string; configFile: string };
}

/** 外观：明暗模式 × 个人风格（与 globals.css 的 data-mode / data-style 对应） */
const MODES = [
  { id: 'light', label: '浅色', swatch: '#F8FAF7' },
  { id: 'dark', label: '深色', swatch: '#0C0F0E' },
] as const;
const STYLES = [
  { id: 'default', label: '标准', desc: 'M3 森林绿 · 薄荷', swatches: ['#2D6A51', '#B1F0D1', '#F8FAF7'] },
  { id: 'nordic', label: 'Nordic Ink', desc: '深夜板岩 + 冰川青 + 暖铜', swatches: ['#0D1117', '#5AA8A8', '#D8A860'] },
  { id: 'matcha', label: 'Matcha Chalk', desc: '矿物粉笔 + 森林橄榄 + 陶土', swatches: ['#EEF1EC', '#3B5B49', '#8A462C'] },
] as const;

export default function SettingsPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; detail?: string; ttftMs?: number; totalMs?: number; latencyMs?: number; sample?: string; reason?: string } | null>(null);
  const [mode, setMode] = useState<string>('dark');
  const [style, setStyle] = useState<string>('default');

  useEffect(() => {
    fetch('/api/learner').then((r) => r.json()).then(setStatus).catch(() => {});
    const savedMode = localStorage.getItem('openlango-mode');
    const savedStyle = localStorage.getItem('openlango-style');
    const m = savedMode === 'light' || savedMode === 'dark' ? savedMode : 'dark';
    const st = ['default', 'nordic', 'matcha'].includes(savedStyle ?? '') ? savedStyle! : 'default';
    setMode(m);
    setStyle(st);
    document.documentElement.dataset.mode = m;
    document.documentElement.dataset.style = st;
  }, []);

  function pick(nextMode: string, nextStyle: string) {
    setMode(nextMode);
    setStyle(nextStyle);
    localStorage.setItem('openlango-mode', nextMode);
    localStorage.setItem('openlango-style', nextStyle);
    document.documentElement.dataset.mode = nextMode;
    document.documentElement.dataset.style = nextStyle;
  }

  async function test() {
    setTesting(true);
    setResult(null);
    try {
      const res = await fetch('/api/llm-test', { method: 'POST' });
      setResult(await res.json());
    } catch {
      setResult({ ok: false, detail: '请求失败：dev 服务是否在跑？' });
    }
    setTesting(false);
  }

  const paths = status?.paths;

  return (
    <PageShell>
      <PageHeader
        eyebrow="System & Provider"
        title="设置与状态"
        description="随时更换模型供应商，不会丢失你的 CEFR 等级、FSRS 队列或已保存词汇。"
        badges={
          status && !status.llmConfigured ? (
            <span className="inline-flex items-center gap-gutter-xs rounded-full bg-warn-container px-3 py-1.5 font-label text-label-md text-on-warn-container">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">warning</span>
              模型未配置 · .env
            </span>
          ) : undefined
        }
      />

      <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-gutter-lg lg:col-span-8">
          {/* 外观 */}
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <header className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-display text-title-lg text-foreground">外观</h2>
                <p className="text-body-md text-muted-foreground">明暗模式与配色风格自由组合，保存在本浏览器。</p>
              </div>
              <span className="rounded-full bg-surface-high px-3 py-1 font-mono text-mono-sm text-muted-foreground">Appearance</span>
            </header>

            <div className="mt-gutter-lg">
              <span className="font-label text-label-md text-muted-foreground">明暗模式</span>
              <div className="mt-gutter-sm flex gap-gutter-sm">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => pick(m.id, style)}
                    className={`inline-flex items-center gap-gutter-sm rounded-full px-4 py-2 font-label text-label-md transition-colors ${
                      mode === m.id ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: m.swatch }} />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-gutter-lg">
              <span className="font-label text-label-md text-muted-foreground">配色风格</span>
              <div className="mt-gutter-sm grid gap-gutter-sm sm:grid-cols-3">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => pick(mode, st.id)}
                    className={`rounded-md border px-gutter-md py-gutter-md text-left transition-colors ${
                      style === st.id ? 'border-primary bg-surface-high' : 'border-outline-variant bg-surface hover:border-primary'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {st.swatches.map((c) => (
                        <span key={c} className="h-4 w-4 rounded-full border border-black/10" style={{ background: c }} />
                      ))}
                    </div>
                    <div className="mt-gutter-sm font-label text-label-lg text-foreground">{st.label}</div>
                    <div className="text-body-sm text-muted-foreground">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 模型供应商 */}
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <header className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-display text-title-lg text-foreground">模型供应商</h2>
                <p className="text-body-md text-muted-foreground">通过本地工作区的环境变量配置。</p>
              </div>
              <code className="rounded-sm bg-surface px-2 py-1 font-mono text-mono-sm text-primary">.env</code>
            </header>
            <div className="mt-gutter-md flex flex-wrap gap-gutter-sm">
              <span className="rounded-full bg-primary px-4 py-1.5 font-label text-label-md text-on-primary">OpenAI-Compatible</span>
              <span className="rounded-full border border-outline-variant bg-surface px-4 py-1.5 font-label text-label-md text-muted-foreground">Anthropic</span>
              <span className="rounded-full border border-outline-variant bg-surface px-4 py-1.5 font-label text-label-md text-muted-foreground">Local Ollama</span>
            </div>
            <div className="mt-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface px-gutter-md py-3">
                <span className="font-mono text-mono-sm text-muted-foreground">LLM_BASE_URL</span>
                <span className="font-mono text-mono-md text-foreground">按 config 配置</span>
              </div>
              <div className="flex items-center justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface px-gutter-md py-3">
                <span className="font-mono text-mono-sm text-muted-foreground">LLM_MODEL</span>
                <span className="font-mono text-mono-md text-foreground">按 config 配置</span>
              </div>
              <div className={`flex items-center justify-between gap-gutter-md rounded-md border px-gutter-md py-3 ${status?.llmConfigured ? 'border-outline-variant bg-surface' : 'border-warn/40 bg-warn-container/20'}`}>
                <span className="font-mono text-mono-sm text-muted-foreground">LLM_API_KEY</span>
                <span className="font-mono text-mono-md text-foreground">
                  {status === null ? '解析中…' : status.llmConfigured ? '已在 .env 设置' : '未设置'}
                </span>
              </div>
            </div>
            <div className="mt-gutter-lg flex flex-wrap items-center gap-gutter-md">
              <Button onClick={test} disabled={testing}>
                {testing ? '测试中…（最长 30 秒）' : '测试连接'}
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
              </Button>
              {result && (
                <span className={`text-body-md ${result.ok ? 'text-primary' : 'text-danger'}`}>
                  {result.ok
                    ? `调用成功 · 首 token ${result.ttftMs}ms · 总耗时 ${result.totalMs}ms · ${result.sample}`
                    : `${result.reason === 'not-configured' ? '未配置' : '调用失败'}：${result.detail ?? ''}`}
                </span>
              )}
            </div>
          </section>

          {/* 配置位置 */}
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-xl">
            <h2 className="font-display text-title-lg text-foreground">配置在哪改</h2>
            <p className="mt-1 text-body-md text-muted-foreground">文件态配置，无表单 UI；key 永不进 git。</p>
            <div className="mt-gutter-md flex flex-col gap-gutter-sm text-body-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span>🔑 API key：</span>
                <code className="break-all rounded-sm bg-surface px-2 py-1 font-mono text-mono-sm">{paths?.envFile ?? '解析中…'}</code>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span>🎛 模型路由：</span>
                <code className="break-all rounded-sm bg-surface px-2 py-1 font-mono text-mono-sm">{paths?.configFile ?? '解析中…'}</code>
              </div>
              <div className="text-body-sm text-muted-foreground">两处文件修改后都要重启 <code className="rounded-sm bg-surface px-1.5 font-mono text-mono-sm">pnpm web:dev</code> 才生效。</div>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-gutter-lg lg:col-span-4">
          <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
            <h2 className="font-display text-title-lg text-foreground">学习状态</h2>
            <p className="mt-1 text-body-sm text-muted-foreground">存于本地 SQLite，换模型不会重置进度。</p>
            <div className="mt-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between rounded-md bg-surface px-gutter-md py-2.5 text-body-md">
                <span className="text-muted-foreground">数据库</span>
                <span className="font-mono text-mono-sm">openlango.db</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-surface px-gutter-md py-2.5 text-body-md">
                <span className="text-muted-foreground">CEFR 基线</span>
                <span className="font-mono text-mono-md text-primary">
                  {status?.llmConfigured ? '5 技能' : '未定级'}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
            <h2 className="font-display text-title-lg text-foreground">校准与导出</h2>
            <p className="mt-1 text-body-sm text-muted-foreground">重新测试等级，或导出离线牌组。</p>
            <div className="mt-gutter-md flex flex-col gap-gutter-sm">
              <Button variant="secondary" onClick={() => window.open('/api/export/anki', '_blank')} className="w-full justify-start">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">download</span>
                下载 Anki 牌组
              </Button>
              <a href="/placement" className="rounded-full border border-outline-variant bg-surface px-5 py-2.5 text-center font-label text-label-lg text-foreground transition-colors hover:border-primary">
                重做定级测试
              </a>
            </div>
          </section>

          <section className="rounded-lg border border-outline-variant bg-card p-gutter-lg">
            <h2 className="font-display text-title-lg text-foreground">关于偏好</h2>
            <p className="mt-gutter-sm text-body-sm text-muted-foreground">
              外观存浏览器本地即点即换；模型、语音通道与成本档位由 YAML / env 决定，界面只读展示。运行时热切换计划放在 v0.2+。
            </p>
            <Badge className="mt-gutter-md">v0.1.0</Badge>
          </section>
        </div>
      </section>
    </PageShell>
  );
}
