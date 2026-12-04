import { useMemo } from 'react';
import { Plus, X } from 'lucide-react';
import { buildLlmsTxt, EMPTY_LLMS, EXAMPLE_LLMS, parseLlmsTxt, type LlmsConfig, type LlmsLink, type LlmsSection, type Problem } from '@/lib/llmsTxt';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { IconButton, InputActions, OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const isConfig = (v: unknown): boolean => {
  const c = v as LlmsConfig;
  return (
    !!c &&
    typeof c.name === 'string' &&
    typeof c.summary === 'string' &&
    typeof c.baseUrl === 'string' &&
    typeof c.details === 'string' &&
    Array.isArray(c.sections) &&
    c.sections.every(
      (s) =>
        typeof s.title === 'string' &&
        typeof s.summary === 'string' &&
        Array.isArray(s.links) &&
        s.links.every((l) => typeof l.title === 'string' && typeof l.url === 'string' && typeof l.note === 'string'),
    )
  );
};

const SOURCES = ['built', 'pasted'] as const;
type Source = (typeof SOURCES)[number];

const inputClass =
  'h-8 min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const areaClass =
  'min-h-16 w-full rounded-md border bg-background px-2.5 py-1.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const radioClass = (on: boolean) =>
  cn('h-8 rounded-md border px-2.5 font-mono text-[12.5px] transition-colors', on ? 'border-foreground bg-foreground text-background' : 'bg-background text-muted-foreground hover:text-foreground');

function SectionEditor({ s, index, onChange, onRemove }: { s: LlmsSection; index: number; onChange: (s: LlmsSection) => void; onRemove: () => void }) {
  const setLink = (i: number, l: LlmsLink) => onChange({ ...s, links: s.links.map((x, j) => (j === i ? l : x)) });
  return (
    <fieldset className="space-y-2 border-b p-4" aria-label={`Section ${index + 1}`}>
      <div className="flex items-center gap-2">
        <legend className="font-mono text-[11.5px] text-faint">section {index + 1}</legend>
        <Button variant="ghost" size="xs" className="ml-auto text-muted-foreground" onClick={onRemove}>
          Remove section
        </Button>
      </div>
      <input value={s.title} onChange={(e) => onChange({ ...s, title: e.target.value })} aria-label={`Section ${index + 1} title`} placeholder="Docs, Products, Optional…" className={cn(inputClass, 'w-full')} />
      <input value={s.summary} onChange={(e) => onChange({ ...s, summary: e.target.value })} aria-label={`Section ${index + 1} summary`} placeholder="Short summary of this section (optional)" className={cn(inputClass, 'w-full')} />
      {s.links.map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1.5">
          <input value={l.title} onChange={(e) => setLink(i, { ...l, title: e.target.value })} aria-label={`Section ${index + 1} link ${i + 1} title`} placeholder="Link title" className={cn(inputClass, 'flex-[1_1_9rem]')} />
          <input value={l.url} onChange={(e) => setLink(i, { ...l, url: e.target.value })} aria-label={`Section ${index + 1} link ${i + 1} URL`} placeholder="https://example.com/page.md" spellCheck={false} autoComplete="off" className={cn(inputClass, 'flex-[2_1_12rem] font-mono')} />
          <input value={l.note} onChange={(e) => setLink(i, { ...l, note: e.target.value })} aria-label={`Section ${index + 1} link ${i + 1} note`} placeholder="Note (optional)" className={cn(inputClass, 'flex-[2_1_10rem]')} />
          <IconButton label={`Remove link ${i + 1} from section ${index + 1}`} onClick={() => onChange({ ...s, links: s.links.filter((_, j) => j !== i) })}>
            <X />
          </IconButton>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...s, links: [...s.links, { title: '', url: '', note: '' }] })}>
        <Plus /> Add link
      </Button>
    </fieldset>
  );
}

const TONE = { error: 'error', warn: 'warn', note: 'muted' } as const;
const LABEL = { error: 'Error', warn: 'Warning', note: 'Note' } as const;

export default function LlmsTxtTool() {
  const [config, setConfig] = useSaved<LlmsConfig>('config', EMPTY_LLMS, isConfig);
  const [source, setSource] = useSaved<Source>('source', 'built', (v) => SOURCES.includes(v as Source));
  const [pasted, setPasted] = useSaved('pasted', '');

  const output = useMemo(() => buildLlmsTxt(config), [config]);
  const text = source === 'built' ? output : pasted;
  const check = useMemo(() => parseLlmsTxt(text), [text]);
  useToolRun(text.trim() ? text : null);

  const pasteFile = (t: string) => {
    setPasted(t);
    setSource('pasted');
  };
  const setSection = (i: number, s: LlmsSection) => setConfig((c) => ({ ...c, sections: c.sections.map((x, j) => (j === i ? s : x)) }));
  const problems: Problem[] = text.trim() ? check.problems : [];
  const errors = problems.filter((p) => p.level === 'error').length;
  const warnings = problems.filter((p) => p.level === 'warn').length;

  return (
    <>
      <ToolBar
        onExample={() => {
          setConfig(EXAMPLE_LLMS);
          setSource('built');
        }}
      />
      <div className="tool-panes">
        <Panel title="builder">
          <div>
            <div className="space-y-2 border-b p-4">
              <label htmlFor="llms-name" className="text-[13px] text-muted-foreground">
                Site or project name (the H1)
              </label>
              <input id="llms-name" value={config.name} onChange={(e) => setConfig((c) => ({ ...c, name: e.target.value }))} placeholder="Acme Anvils" className={cn(inputClass, 'w-full')} />
              <label htmlFor="llms-summary" className="text-[13px] text-muted-foreground">
                Summary (a short blockquote with the key facts)
              </label>
              <textarea id="llms-summary" value={config.summary} onChange={(e) => setConfig((c) => ({ ...c, summary: e.target.value }))} placeholder="What the site is, in a sentence or two" className={areaClass} />
              <label htmlFor="llms-base" className="text-[13px] text-muted-foreground">
                Base URL (optional, for relative links)
              </label>
              <input id="llms-base" value={config.baseUrl} onChange={(e) => setConfig((c) => ({ ...c, baseUrl: e.target.value }))} placeholder="https://example.com/docs/" spellCheck={false} autoComplete="off" className={cn(inputClass, 'w-full font-mono')} />
              <label htmlFor="llms-details" className="text-[13px] text-muted-foreground">
                Details (optional paragraphs; no H1 or H2 headings)
              </label>
              <textarea id="llms-details" value={config.details} onChange={(e) => setConfig((c) => ({ ...c, details: e.target.value }))} placeholder="Anything an agent should know before following the links" className={areaClass} />
            </div>
            {config.sections.map((s, i) => (
              <SectionEditor key={i} s={s} index={i} onChange={(next) => setSection(i, next)} onRemove={() => setConfig((c) => ({ ...c, sections: c.sections.filter((_, j) => j !== i) }))} />
            ))}
            <div className="border-b p-4">
              <Button variant="outline" size="sm" onClick={() => setConfig((c) => ({ ...c, sections: [...c.sections, { title: '', summary: '', links: [{ title: '', url: '', note: '' }] }] }))}>
                <Plus /> Add section
              </Button>
            </div>
          </div>
        </Panel>
        <Panel title="llms.txt" actions={<OutputActions text={output} fileName="llms.txt" mime="text/plain" />}>
          <CodeEditor value={output} readOnly lang={null} ariaLabel="llms.txt output" className="tool-editor" wrap />
        </Panel>
      </div>

      <div className="border-t">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2.5">
          <span className="font-mono text-[12.5px] text-muted-foreground">check</span>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Check">
            {SOURCES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={source === s} onClick={() => setSource(s)} className={radioClass(source === s)}>
                {s === 'built' ? 'the file above' : 'a pasted file'}
              </button>
            ))}
          </div>
        </div>
        {source === 'pasted' && (
          <Panel
            title="pasted llms.txt"
            onFile={pasteFile}
            className="border-b"
            actions={
              <>
                <Button variant="outline" size="xs" disabled={!pasted.trim()} onClick={() => { setConfig(parseLlmsTxt(pasted).config); setSource('built'); }}>
                  Edit in builder
                </Button>
                <InputActions onLoad={pasteFile} onClear={() => setPasted('')} canClear={!!pasted} accept=".txt,.md,text/plain,text/markdown" />
              </>
            }
          >
            <CodeEditor value={pasted} onChange={setPasted} lang={null} placeholder="Paste an llms.txt file, or drop one here" ariaLabel="Pasted llms.txt" className="tool-editor" wrap />
          </Panel>
        )}
        {text.trim() && errors === 0 && warnings === 0 && (
          <StatusLine tone="ok" label="Check result">
            Follows the format: {check.config.name ? `"${check.config.name}", ` : ''}
            {check.config.sections.length} {check.config.sections.length === 1 ? 'section' : 'sections'}, {check.linkCount} {check.linkCount === 1 ? 'link' : 'links'}.
          </StatusLine>
        )}
        {text.trim() && (errors > 0 || warnings > 0) && (
          <StatusLine tone={errors ? 'error' : 'warn'} label="Check result">
            {errors} {errors === 1 ? 'error' : 'errors'}, {warnings} {warnings === 1 ? 'warning' : 'warnings'}
          </StatusLine>
        )}
        {problems.map((p, i) => (
          <StatusLine key={i} tone={TONE[p.level]} label={LABEL[p.level]}>
            {p.line > 0 ? `Line ${p.line}: ` : ''}
            {p.message}
          </StatusLine>
        ))}
        <p className="px-4 py-3 text-[12px] text-faint">
          The check follows the format at llmstxt.org: one H1 with the name, a blockquote summary, optional details, then H2 sections that each hold a list of [name](url) links. llms.txt is a proposal, so what an agent does with the file is up to the agent.
        </p>
      </div>
    </>
  );
}
