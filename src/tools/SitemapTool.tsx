import { useMemo, useState } from 'react';
import { buildSitemapIndex, buildSitemaps, checkSitemap, DEFAULT_OPTIONS, EXAMPLE_URLS, FREQS, MAX_URLS, parseUrlList, type Options } from '@/lib/sitemapXml';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { InputActions, OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const SOURCES = ['built', 'pasted'] as const;
type Source = (typeof SOURCES)[number];
type DateMode = 'each' | 'none' | 'fixed';
const DATE_MODES: DateMode[] = ['each', 'none', 'fixed'];
const PRIORITIES = ['', '1.0', '0.8', '0.5', '0.3', '0.1'];

const selectClass = 'h-8 rounded-md border bg-background px-2 text-[13px]';
const radioClass = (on: boolean) =>
  cn('h-8 rounded-md border px-2.5 font-mono text-[12.5px] transition-colors', on ? 'border-foreground bg-foreground text-background' : 'bg-background text-muted-foreground hover:text-foreground');
const TONE = { error: 'error', warn: 'warn', note: 'muted' } as const;
const LABEL = { error: 'Error', warn: 'Warning', note: 'Note' } as const;

export default function SitemapTool() {
  const [urls, setUrls] = useSaved('urls', '');
  const [dateMode, setDateMode] = useSaved<DateMode>('dateMode', 'each', (v) => DATE_MODES.includes(v as DateMode));
  const [fixed, setFixed] = useSaved('fixed', '');
  const [freq, setFreq] = useSaved('freq', '');
  const [priority, setPriority] = useSaved('priority', '');
  const [source, setSource] = useSaved<Source>('source', 'built', (v) => SOURCES.includes(v as Source));
  const [pasted, setPasted] = useSaved('pasted', '');
  const [part, setPart] = useState(0);
  const [base, setBase] = useState('');

  const parsed = useMemo(() => parseUrlList(urls), [urls]);
  const opts: Options = { lastmod: dateMode === 'fixed' ? fixed || 'none' : dateMode, changefreq: freq, priority };
  const files = useMemo(() => buildSitemaps(parsed.entries, opts), [parsed, dateMode, fixed, freq, priority]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = files[Math.min(part, Math.max(files.length - 1, 0))] ?? '';
  const indexUrls = files.map((_, i) => `${base.replace(/\/+$/, '')}/sitemap-${i + 1}.xml`);
  const indexXml = files.length > 1 && /^https?:\/\//.test(base) ? buildSitemapIndex(indexUrls, '') : '';
  useToolRun(urls.trim() ? urls : null);

  const text = source === 'built' ? shown : pasted;
  const check = useMemo(() => checkSitemap(text), [text]);
  const problems = text.trim() ? check.problems : [];
  const errors = problems.filter((p) => p.level === 'error').length;
  const warnings = problems.filter((p) => p.level === 'warn').length;
  const pasteFile = (t: string) => {
    setPasted(t);
    setSource('pasted');
  };

  return (
    <>
      <ToolBar
        onExample={() => {
          setUrls(EXAMPLE_URLS);
          setDateMode('each');
          setSource('built');
        }}
      >
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Dates
          <select value={dateMode} onChange={(e) => setDateMode(e.target.value as DateMode)} aria-label="Last modified dates" className={selectClass}>
            <option value="each">Use the date after each URL</option>
            <option value="none">No dates</option>
            <option value="fixed">One date for all</option>
          </select>
        </label>
        {dateMode === 'fixed' && <input type="date" value={fixed} onChange={(e) => setFixed(e.target.value)} aria-label="Date for all URLs" className={selectClass} />}
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          changefreq
          <select value={freq} onChange={(e) => setFreq(e.target.value)} aria-label="changefreq" className={selectClass}>
            <option value="">leave out</option>
            {FREQS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          priority
          <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="priority" className={selectClass}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p || 'leave out'}
              </option>
            ))}
          </select>
        </label>
      </ToolBar>
      <div className="tool-panes">
        <Panel
          title="urls"
          onFile={setUrls}
          actions={<InputActions onLoad={setUrls} onClear={() => setUrls('')} canClear={!!urls} accept=".txt,.csv,text/plain,text/csv" />}
        >
          <CodeEditor value={urls} onChange={setUrls} lang={null} placeholder={'One URL per line, with an optional date after it:\nhttps://example.com/\nhttps://example.com/pricing 2026-11-20'} ariaLabel="URLs" className="tool-editor" />
        </Panel>
        <Panel title={files.length > 1 ? `sitemap ${Math.min(part, files.length - 1) + 1} of ${files.length}` : 'sitemap.xml'} actions={<OutputActions text={shown} fileName={files.length > 1 ? `sitemap-${Math.min(part, files.length - 1) + 1}.xml` : 'sitemap.xml'} mime="application/xml" />}>
          <CodeEditor value={shown} readOnly lang="markup" ariaLabel="sitemap.xml output" className="tool-editor" />
        </Panel>
      </div>
      <div className="space-y-1 border-t px-4 py-2.5 text-[12.5px] text-muted-foreground">
        {urls.trim() && (
          <p>
            {parsed.entries.length.toLocaleString('en-US')} {parsed.entries.length === 1 ? 'URL' : 'URLs'}
            {parsed.duplicates > 0 && `, ${parsed.duplicates} repeated ${parsed.duplicates === 1 ? 'URL' : 'URLs'} left out`}
            {parsed.skipped.length > 0 && `, ${parsed.skipped.length} ${parsed.skipped.length === 1 ? 'line' : 'lines'} skipped because ${parsed.skipped.length === 1 ? 'it is' : 'they are'} not an absolute http or https URL (first: line ${parsed.skipped[0].line})`}.
          </p>
        )}
        {files.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span>
              More than {MAX_URLS.toLocaleString('en-US')} URLs, so it is split into {files.length} files. Show file
            </span>
            <select value={Math.min(part, files.length - 1)} onChange={(e) => setPart(Number(e.target.value))} aria-label="Sitemap file" className={selectClass}>
              {files.map((_, i) => (
                <option key={i} value={i}>
                  {i + 1}
                </option>
              ))}
            </select>
            <input value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://example.com" aria-label="Where the files will be hosted" spellCheck={false} className={cn(selectClass, 'w-56 font-mono')} />
            {indexXml && <OutputActions text={indexXml} fileName="sitemap-index.xml" mime="application/xml" />}
          </div>
        )}
      </div>

      <div className="border-t">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2.5">
          <span className="font-mono text-[12.5px] text-muted-foreground">check</span>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Check">
            {SOURCES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={source === s} onClick={() => setSource(s)} className={radioClass(source === s)}>
                {s === 'built' ? 'the file above' : 'a pasted sitemap'}
              </button>
            ))}
          </div>
        </div>
        {source === 'pasted' && (
          <Panel title="pasted sitemap.xml" onFile={pasteFile} className="border-b" actions={<InputActions onLoad={pasteFile} onClear={() => setPasted('')} canClear={!!pasted} accept=".xml,text/xml,application/xml" />}>
            <CodeEditor value={pasted} onChange={setPasted} lang="markup" placeholder="Paste a sitemap.xml or sitemap index, or drop a file here" ariaLabel="Pasted sitemap" className="tool-editor" />
          </Panel>
        )}
        {text.trim() && errors === 0 && warnings === 0 && (
          <StatusLine tone="ok" label="Check result">
            Follows the protocol: {check.urls.toLocaleString('en-US')} {check.kind === 'sitemapindex' ? (check.urls === 1 ? 'sitemap' : 'sitemaps') : check.urls === 1 ? 'URL' : 'URLs'}.
          </StatusLine>
        )}
        {text.trim() && (errors > 0 || warnings > 0) && (
          <StatusLine tone={errors ? 'error' : 'warn'} label="Check result">
            {errors} {errors === 1 ? 'error' : 'errors'}, {warnings} {warnings === 1 ? 'warning' : 'warnings'}
          </StatusLine>
        )}
        {problems.map((p, i) => (
          <StatusLine key={i} tone={TONE[p.level]} label={LABEL[p.level]}>
            {p.message}
          </StatusLine>
        ))}
        <p className="px-4 py-3 text-[12px] text-faint">
          The check follows the sitemaps.org protocol: absolute URLs, at most 50,000 URLs and 50 MB per file, valid dates, escaped characters. It does not fetch your URLs, so it cannot tell whether a page exists or is allowed in robots.txt.
        </p>
      </div>
    </>
  );
}
