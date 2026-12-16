import { useMemo, useRef } from 'react';
import { buildPreview, EXAMPLE, fromHtml, LAYOUTS, notes, urlTrail, type Device, type Measure } from '@/lib/serpPreview';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const DEVICES: Device[] = ['desktop', 'mobile'];
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const areaClass =
  'min-h-20 w-full rounded-md border bg-background px-2.5 py-1.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const radioClass = (on: boolean) =>
  cn('h-8 rounded-md border px-2.5 font-mono text-[12.5px] transition-colors', on ? 'border-foreground bg-foreground text-background' : 'bg-background text-muted-foreground hover:text-foreground');

function useMeasure(): Measure {
  const ctx = useRef<CanvasRenderingContext2D | null>(null);
  return useMemo(
    () => (text, px, bold) => {
      if (!ctx.current) ctx.current = document.createElement('canvas').getContext('2d');
      const c = ctx.current;
      if (!c) return text.length * px * 0.5;
      c.font = `${bold ? 'bold ' : ''}${px}px Arial, Helvetica, sans-serif`;
      return c.measureText(text).width;
    },
    [],
  );
}

export default function SerpPreviewTool() {
  const [title, setTitle] = useSaved('title', '');
  const [url, setUrl] = useSaved('url', '');
  const [desc, setDesc] = useSaved('desc', '');
  const [device, setDevice] = useSaved<Device>('device', 'desktop', (v) => DEVICES.includes(v as Device));
  const [theme, setTheme] = useSaved<Theme>('theme', 'light', (v) => THEMES.includes(v as Theme));
  const [html, setHtml] = useSaved('html', '');
  const measure = useMeasure();

  const p = useMemo(() => buildPreview(title, desc, device, measure), [title, desc, device, measure]);
  const trail = useMemo(() => urlTrail(url), [url]);
  const list = useMemo(() => notes(title, desc, device, p), [title, desc, device, p]);
  const L = LAYOUTS[device];
  const dark = theme === 'dark';
  useToolRun(title.trim() || desc.trim() ? `${title}\n${desc}` : null);

  const readHtml = () => {
    const r = fromHtml(html);
    if (r.title) setTitle(r.title);
    if (r.description) setDesc(r.description);
    if (r.url) setUrl(r.url);
  };

  return (
    <>
      <ToolBar
        onExample={() => {
          setTitle(EXAMPLE.title);
          setUrl(EXAMPLE.url);
          setDesc(EXAMPLE.description);
        }}
      >
        <div className="flex gap-1.5" role="radiogroup" aria-label="Device">
          {DEVICES.map((d) => (
            <button key={d} type="button" role="radio" aria-checked={device === d} onClick={() => setDevice(d)} className={radioClass(device === d)}>
              {d}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Preview theme">
          {THEMES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={theme === t} onClick={() => setTheme(t)} className={radioClass(theme === t)}>
              {t}
            </button>
          ))}
        </div>
      </ToolBar>
      <div className="tool-panes">
        <Panel title="page">
          <div className="space-y-2 p-4">
            <label htmlFor="serp-title" className="text-[13px] text-muted-foreground">
              Title ({p.titleChars} characters, about {p.titleUsedPx}px)
            </label>
            <input id="serp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Page title" className={inputClass} />
            <label htmlFor="serp-url" className="text-[13px] text-muted-foreground">
              URL
            </label>
            <input id="serp-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/page" spellCheck={false} autoComplete="off" className={cn(inputClass, 'font-mono')} />
            <label htmlFor="serp-desc" className="text-[13px] text-muted-foreground">
              Description ({p.descChars} characters, about {p.descUsedPx}px)
            </label>
            <textarea id="serp-desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Meta description" className={areaClass} />
          </div>
        </Panel>
        <Panel title="preview">
          <div className="p-4">
            {/* Kept at the real column width (scrolls on a narrow screen), so the line breaks match the measured ones */}
            <div className="overflow-x-auto">
              <div
                className={cn('rounded-lg border p-4', dark ? 'border-[#3c4043] bg-[#202124]' : 'border-[#dadce0] bg-white')}
                style={{ width: L.titleWidth + 34, fontFamily: 'Arial, Helvetica, sans-serif' }}
                data-testid="serp-card"
              >
                <div className={cn('truncate text-[14px] leading-[20px]', dark ? 'text-[#bdc1c6]' : 'text-[#202124]')} style={{ width: L.titleWidth }}>
                  {trail ? (
                    <>
                      {trail.site}
                      <span className={dark ? 'text-[#9aa0a6]' : 'text-[#4d5156]'}>{trail.trail}</span>
                    </>
                  ) : (
                    <span className={dark ? 'text-[#9aa0a6]' : 'text-[#4d5156]'}>https://example.com</span>
                  )}
                </div>
                <div className={cn('mt-1 text-[20px] leading-[26px]', dark ? 'text-[#8ab4f8]' : 'text-[#1a0dab]')} style={{ width: L.titleWidth }}>
                  {p.title.lines.length ? p.title.lines.map((l, i) => <div key={i}>{l}</div>) : <div className="opacity-50">Page title</div>}
                </div>
                <div className={cn('mt-1 text-[14px] leading-[22px]', dark ? 'text-[#bdc1c6]' : 'text-[#4d5156]')} style={{ width: L.descWidth }}>
                  {p.description.lines.length ? p.description.lines.map((l, i) => <div key={i}>{l}</div>) : <div className="opacity-50">The description goes here.</div>}
                </div>
              </div>
            </div>
            <p className="mt-2 text-[12px] text-faint">Drawn at the width a {device} results column usually has. Not a screenshot of a real results page.</p>
          </div>
        </Panel>
      </div>
      <div className="border-t">
        {list.map((n, i) => (
          <StatusLine key={i} tone={n.level === 'warn' ? 'warn' : 'muted'} label={n.level === 'warn' ? 'Warning' : 'Note'}>
            {n.message}
          </StatusLine>
        ))}
      </div>
      <div className="border-t">
        <Panel
          title="read from page html"
          actions={
            <Button variant="outline" size="xs" disabled={!html.trim()} onClick={readHtml}>
              Fill from HTML
            </Button>
          }
        >
          <CodeEditor value={html} onChange={setHtml} lang="markup" placeholder="Paste a page's HTML to fill the title, description and canonical URL above" ariaLabel="Page HTML" className="tool-editor" />
        </Panel>
        <p className="px-4 py-3 text-[12px] text-faint">
          Widths are measured in your browser in Arial and are approximate. Search engines do not publish exact limits, and they can rewrite titles and snippets. The text you paste stays in your browser.
        </p>
      </div>
    </>
  );
}
