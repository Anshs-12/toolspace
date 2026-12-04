import { useMemo, useState } from 'react';
import { checkParams, DEFAULT_OPTIONS, EMPTY, EXAMPLE, EXAMPLE_URLS, KEYS, readUrl, tagAll, type Key, type Options, type Params, type Spaces } from '@/lib/utm';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { InputActions, OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const LABELS: Record<Key, { label: string; hint: string; placeholder: string }> = {
  utm_source: { label: 'Source', hint: 'where the link is: newsletter, linkedin', placeholder: 'newsletter' },
  utm_medium: { label: 'Medium', hint: 'the channel: email, cpc, social', placeholder: 'email' },
  utm_campaign: { label: 'Campaign', hint: 'the promotion or name', placeholder: 'spring_sale' },
  utm_id: { label: 'Campaign ID', hint: 'optional', placeholder: '' },
  utm_term: { label: 'Term', hint: 'paid keyword, optional', placeholder: '' },
  utm_content: { label: 'Content', hint: 'tells two links in one place apart, optional', placeholder: 'top_link' },
};
const SPACES: { id: Spaces; label: string }[] = [
  { id: 'dash', label: 'spaces become -' },
  { id: 'underscore', label: 'spaces become _' },
  { id: 'encode', label: 'spaces become %20' },
];

const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const isParams = (v: unknown): boolean => {
  const x = v as Params;
  return !!x && KEYS.every((k) => typeof x[k] === 'string');
};
const isOptions = (v: unknown): boolean => {
  const o = v as Options;
  return !!o && typeof o.lowercase === 'boolean' && SPACES.some((s) => s.id === o.spaces);
};

export default function UtmTool() {
  const [urls, setUrls] = useSaved('urls', '');
  const [params, setParams] = useSaved<Params>('params', EMPTY, isParams);
  const [opts, setOpts] = useSaved<Options>('opts', DEFAULT_OPTIONS, isOptions);
  const [read, setRead] = useState('');
  const [readNote, setReadNote] = useState('');

  const result = useMemo(() => tagAll(urls, params, opts), [urls, params, opts]);
  const problems = useMemo(() => checkParams(params, opts), [params, opts]);
  const bad = result.lines.filter((l) => l.error);
  useToolRun(result.urls || null);

  const fromUrl = () => {
    const r = readUrl(read);
    if (!r) {
      setReadNote('That is not a full http or https URL.');
      return;
    }
    setParams(r.params);
    setUrls(r.base);
    setReadNote(KEYS.some((k) => r.params[k]) ? 'Read the parameters into the form and the rest of the URL into the box.' : 'No utm parameters found. The URL went into the box.');
  };

  return (
    <>
      <ToolBar
        onExample={() => {
          setUrls(EXAMPLE_URLS);
          setParams(EXAMPLE);
        }}
      >
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <input type="checkbox" checked={opts.lowercase} onChange={(e) => setOpts((o) => ({ ...o, lowercase: e.target.checked }))} />
          lowercase values
        </label>
        <select value={opts.spaces} onChange={(e) => setOpts((o) => ({ ...o, spaces: e.target.value as Spaces }))} aria-label="Spaces" className="h-8 rounded-md border bg-background px-2 text-[13px]">
          {SPACES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </ToolBar>
      <div className="tool-panes">
        <Panel title="campaign">
          <div className="space-y-2 p-4">
            {KEYS.map((k) => (
              <div key={k} className="space-y-1">
                <label htmlFor={`utm-${k}`} className="flex items-baseline gap-2 text-[13px] text-muted-foreground">
                  {LABELS[k].label} <span className="font-mono text-[11px] text-faint">{k}</span>
                  <span className="text-[11.5px] text-faint">{LABELS[k].hint}</span>
                </label>
                <input id={`utm-${k}`} value={params[k]} onChange={(e) => setParams((x) => ({ ...x, [k]: e.target.value }))} placeholder={LABELS[k].placeholder} spellCheck={false} autoComplete="off" className={inputClass} />
              </div>
            ))}
            <div className="space-y-1 border-t pt-3">
              <label htmlFor="utm-read" className="text-[13px] text-muted-foreground">
                Or read a tagged URL into the form
              </label>
              <div className="flex gap-1.5">
                <input id="utm-read" value={read} onChange={(e) => setRead(e.target.value)} placeholder="https://example.com/?utm_source=x&utm_medium=email" spellCheck={false} autoComplete="off" className={cn(inputClass, 'font-mono')} />
                <Button variant="outline" size="sm" disabled={!read.trim()} onClick={fromUrl}>
                  Read
                </Button>
              </div>
              {readNote && <p className="text-[12px] text-faint">{readNote}</p>}
            </div>
          </div>
        </Panel>
        <div className="flex min-w-0 flex-col">
          <Panel title="urls" onFile={setUrls} actions={<InputActions onLoad={setUrls} onClear={() => setUrls('')} canClear={!!urls} accept=".txt,.csv,text/plain" />}>
            <CodeEditor value={urls} onChange={setUrls} lang={null} placeholder={'One URL per line:\nhttps://example.com/pricing'} ariaLabel="URLs" className="tool-editor" />
          </Panel>
          <Panel title="tagged urls" actions={<OutputActions text={result.urls} fileName="tagged-urls.txt" mime="text/plain" />}>
            <CodeEditor value={result.urls} readOnly lang={null} ariaLabel="Tagged URLs" className="tool-editor" />
          </Panel>
        </div>
      </div>
      <div className="border-t">
        {bad.map((l, i) => (
          <StatusLine key={i} tone="error" label="Error">
            {l.input.slice(0, 60)}: {l.error}
          </StatusLine>
        ))}
        {problems.map((p, i) => (
          <StatusLine key={i} tone={p.level === 'warn' ? 'warn' : 'muted'} label={p.level === 'warn' ? 'Warning' : 'Note'}>
            {p.message}
          </StatusLine>
        ))}
        <p className="px-4 py-3 text-[12px] text-faint">
          Other query parameters and the #fragment stay as they were, and existing utm parameters are replaced. The naming advice follows Google Analytics Help. Runs in your browser; your URLs are not uploaded.
        </p>
      </div>
    </>
  );
}
