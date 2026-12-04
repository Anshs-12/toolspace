import { useMemo, useState } from 'react';
import { addSource, checkPolicy, FETCH, formatOutput, FORMATS, OTHER, parsePolicy, PRESETS, removeDirective, formatPolicy, type Format } from '@/lib/csp';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { InputActions, OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const inputClass =
  'h-8 min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const FORMAT_IDS = FORMATS.map((f) => f.id as string);

export default function CspTool() {
  const [policy, setPolicy] = useSaved('policy', '');
  const [fmt, setFmt] = useSaved<Format>('format', 'header', (v) => typeof v === 'string' && FORMAT_IDS.includes(v));
  const [dir, setDir] = useState('script-src');
  const [src, setSrc] = useState('');

  const ds = useMemo(() => parsePolicy(policy), [policy]);
  const findings = useMemo(() => checkPolicy(ds), [ds]);
  const out = useMemo(() => formatOutput(ds, fmt), [ds, fmt]);
  useToolRun(out || null);

  const add = () => {
    setPolicy(formatPolicy(addSource(ds, dir, src)));
    setSrc('');
  };

  return (
    <>
      <ToolBar onExample={() => setPolicy(PRESETS[0].policy)}>
        <select
          aria-label="Start from a preset"
          value=""
          onChange={(e) => {
            const p = PRESETS.find((x) => x.id === e.target.value);
            if (p) setPolicy(p.policy);
          }}
          className="h-8 rounded-md border bg-background px-2 text-[13px]"
        >
          <option value="">Start from a preset</option>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <select value={fmt} onChange={(e) => setFmt(e.target.value as Format)} aria-label="Output format" className="h-8 rounded-md border bg-background px-2 text-[13px]">
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </ToolBar>
      <div className="tool-panes">
        <div className="flex min-w-0 flex-col">
          <Panel title="policy" onFile={setPolicy} actions={<InputActions onLoad={setPolicy} onClear={() => setPolicy('')} canClear={!!policy} accept=".txt,text/plain" />}>
            <CodeEditor value={policy} onChange={setPolicy} lang={null} placeholder={"Paste a policy to check it, or build one below:\ndefault-src 'self'; object-src 'none'"} ariaLabel="Policy" className="tool-editor" />
          </Panel>
          <div className="space-y-1 border-t p-3">
            <label htmlFor="csp-src" className="text-[13px] text-muted-foreground">
              Add a source to a directive
            </label>
            <div className="flex flex-wrap gap-1.5">
              <select value={dir} onChange={(e) => setDir(e.target.value)} aria-label="Directive" className="h-8 rounded-md border bg-background px-2 text-[13px]">
                {[...FETCH, ...OTHER].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                id="csp-src"
                value={src}
                onChange={(e) => setSrc(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && add()}
                placeholder={"'self'  https://cdn.example.com  'none'"}
                spellCheck={false}
                autoComplete="off"
                className={`${inputClass} min-w-[12rem] flex-1 font-mono`}
              />
              <Button variant="outline" size="sm" onClick={add}>
                Add
              </Button>
              <Button variant="outline" size="sm" disabled={!ds.some((d) => d.name === dir)} onClick={() => setPolicy(formatPolicy(removeDirective(ds, dir)))}>
                Remove directive
              </Button>
            </div>
          </div>
        </div>
        <Panel title="output" actions={<OutputActions text={out} fileName="csp.txt" mime="text/plain" />}>
          <CodeEditor value={out} readOnly lang={null} ariaLabel="CSP output" className="tool-editor" />
        </Panel>
      </div>
      <div className="border-t">
        {findings.map((f, i) => (
          <StatusLine key={i} tone={f.level === 'error' ? 'error' : f.level === 'warn' ? 'warn' : 'muted'} label={f.level === 'error' ? 'Error' : f.level === 'warn' ? 'Warning' : 'Note'}>
            {f.message}
          </StatusLine>
        ))}
        <p className="px-4 py-3 text-[12px] text-faint">
          The check reads the policy text only. It does not scan your site or know which resources your pages load, so try the policy in Report-Only mode first. Runs in your browser; nothing is uploaded.
        </p>
      </div>
    </>
  );
}
