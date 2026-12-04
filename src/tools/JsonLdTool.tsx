import { useMemo } from 'react';
import { Plus, X } from 'lucide-react';
import { buildObject, checkJsonLd, EMPTY, EXAMPLES, toJson, toScript, TYPES, type Crumb, type TypeId, type Values } from '@/lib/jsonLd';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { IconButton, InputActions, OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const SOURCES = ['built', 'pasted'] as const;
type Source = (typeof SOURCES)[number];
const WRAPS = ['json', 'script'] as const;
type Wrap = (typeof WRAPS)[number];

const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const areaClass =
  'min-h-16 w-full rounded-md border bg-background px-2.5 py-1.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const radioClass = (on: boolean) =>
  cn('h-8 rounded-md border px-2.5 font-mono text-[12.5px] transition-colors', on ? 'border-foreground bg-foreground text-background' : 'bg-background text-muted-foreground hover:text-foreground');
const TONE = { error: 'error', warn: 'warn', note: 'muted' } as const;
const LABEL = { error: 'Error', warn: 'Warning', note: 'Note' } as const;
const TAG = { required: 'required', recommended: 'recommended', optional: 'optional' } as const;

const isValues = (v: unknown): boolean => {
  const x = v as Values;
  return !!x && typeof x.fields === 'object' && !!x.fields && Array.isArray(x.crumbs) && x.crumbs.every((c) => typeof c.name === 'string' && typeof c.url === 'string');
};
const isTypeId = (v: unknown) => TYPES.some((t) => t.id === v);

export default function JsonLdTool() {
  const [typeId, setTypeId] = useSaved<TypeId>('type', 'Organization', isTypeId);
  const [values, setValues] = useSaved<Values>('values', EMPTY, isValues);
  const [wrap, setWrap] = useSaved<Wrap>('wrap', 'script', (v) => WRAPS.includes(v as Wrap));
  const [source, setSource] = useSaved<Source>('source', 'built', (v) => SOURCES.includes(v as Source));
  const [pasted, setPasted] = useSaved('pasted', '');

  const spec = TYPES.find((t) => t.id === typeId) ?? TYPES[0];
  const json = useMemo(() => toJson(buildObject(spec, values)), [spec, values]);
  const output = wrap === 'script' ? toScript(json) : json;
  const text = source === 'built' ? json : pasted;
  const check = useMemo(() => checkJsonLd(text), [text]);
  const problems = text.trim() ? check.problems : [];
  const errors = problems.filter((p) => p.level === 'error').length;
  const warnings = problems.filter((p) => p.level === 'warn').length;
  useToolRun(json || null);

  const setField = (path: string, v: string) => setValues((x) => ({ ...x, fields: { ...x.fields, [path]: v } }));
  const setCrumb = (i: number, c: Crumb) => setValues((x) => ({ ...x, crumbs: x.crumbs.map((y, j) => (j === i ? c : y)) }));
  const pasteFile = (t: string) => {
    setPasted(t);
    setSource('pasted');
  };

  return (
    <>
      <ToolBar
        onExample={() => {
          setValues(EXAMPLES[typeId]);
          setSource('built');
        }}
      >
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Type
          <select value={typeId} onChange={(e) => setTypeId(e.target.value as TypeId)} aria-label="Schema type" className="h-8 rounded-md border bg-background px-2 text-[13px]">
            {TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Output">
          {WRAPS.map((w) => (
            <button key={w} type="button" role="radio" aria-checked={wrap === w} onClick={() => setWrap(w)} className={radioClass(wrap === w)}>
              {w === 'json' ? 'JSON only' : 'script tag'}
            </button>
          ))}
        </div>
      </ToolBar>
      <div className="tool-panes">
        <Panel title={spec.label}>
          <div className="space-y-2 p-4">
            {spec.id === 'BreadcrumbList' ? (
              <>
                {values.crumbs.map((c, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-1.5">
                    <input value={c.name} onChange={(e) => setCrumb(i, { ...c, name: e.target.value })} aria-label={`Breadcrumb ${i + 1} name`} placeholder="Name" className={cn(inputClass, 'flex-[1_1_8rem]')} />
                    <input value={c.url} onChange={(e) => setCrumb(i, { ...c, url: e.target.value })} aria-label={`Breadcrumb ${i + 1} URL`} placeholder="https://example.com/page" spellCheck={false} className={cn(inputClass, 'flex-[2_1_12rem] font-mono')} />
                    <IconButton label={`Remove breadcrumb ${i + 1}`} onClick={() => setValues((x) => ({ ...x, crumbs: x.crumbs.filter((_, j) => j !== i) }))}>
                      <X />
                    </IconButton>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setValues((x) => ({ ...x, crumbs: [...x.crumbs, { name: '', url: '' }] }))}>
                  <Plus /> Add item
                </Button>
                <p className="text-[12px] text-faint">Leave the URL empty on the last item, the current page.</p>
              </>
            ) : (
              spec.fields.map((f) => {
                const id = `jl-${spec.id}-${f.path}`;
                return (
                  <div key={f.path} className="space-y-1">
                    <label htmlFor={id} className="flex items-baseline gap-2 text-[13px] text-muted-foreground">
                      {f.label}
                      <span className="font-mono text-[11px] text-faint">{TAG[f.level]}</span>
                    </label>
                    {f.kind === 'long' ? (
                      <textarea id={id} value={values.fields[f.path] ?? ''} onChange={(e) => setField(f.path, e.target.value)} placeholder={f.placeholder} className={areaClass} />
                    ) : (
                      <input id={id} value={values.fields[f.path] ?? ''} onChange={(e) => setField(f.path, e.target.value)} placeholder={f.placeholder} spellCheck={false} autoComplete="off" className={cn(inputClass, f.kind === 'url' && 'font-mono')} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Panel>
        <Panel title="json-ld" actions={<OutputActions text={output} fileName="schema.json" mime="application/ld+json" />}>
          <CodeEditor value={output} readOnly lang={wrap === 'script' ? 'markup' : 'c'} ariaLabel="JSON-LD output" className="tool-editor" wrap />
        </Panel>
      </div>

      <div className="border-t">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2.5">
          <span className="font-mono text-[12.5px] text-muted-foreground">check</span>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Check">
            {SOURCES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={source === s} onClick={() => setSource(s)} className={radioClass(source === s)}>
                {s === 'built' ? 'the JSON-LD above' : 'pasted JSON-LD'}
              </button>
            ))}
          </div>
        </div>
        {source === 'pasted' && (
          <Panel title="pasted json-ld" onFile={pasteFile} className="border-b" actions={<InputActions onLoad={pasteFile} onClear={() => setPasted('')} canClear={!!pasted} accept=".json,.jsonld,.html,text/html,application/json" />}>
            <CodeEditor value={pasted} onChange={setPasted} lang="markup" placeholder="Paste JSON-LD or a whole script block, or drop a file here" ariaLabel="Pasted JSON-LD" className="tool-editor" wrap />
          </Panel>
        )}
        {text.trim() && errors === 0 && warnings === 0 && (
          <StatusLine tone="ok" label="Check result">
            No missing fields found for {check.found.join(', ') || 'this JSON'}.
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
          Required and recommended fields follow Google Search Central&apos;s structured data pages. Put the script tag in the head or body of the page it describes, and only describe what is visible on that page. Runs in your browser; nothing is uploaded.
        </p>
      </div>
    </>
  );
}
