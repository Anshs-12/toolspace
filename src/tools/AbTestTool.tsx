import { useMemo } from 'react';
import { abTest, sampleSize } from '@/lib/abTest';
import { OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

interface Form {
  av: string;
  ac: string;
  bv: string;
  bc: string;
  conf: string;
  base: string;
  lift: string;
  power: string;
}
const EMPTY: Form = { av: '', ac: '', bv: '', bc: '', conf: '0.95', base: '', lift: '', power: '0.8' };
const EXAMPLE: Form = { av: '1000', ac: '120', bv: '1000', bc: '150', conf: '0.95', base: '5', lift: '20', power: '0.8' };
const isForm = (v: unknown) => !!v && typeof (v as Form).av === 'string' && typeof (v as Form).power === 'string';

const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const pct = (x: number, d = 2) => `${(x * 100).toFixed(d)}%`;
const sgn = (x: number, d = 2) => `${x >= 0 ? '+' : '-'}${Math.abs(x * 100).toFixed(d)}`;
const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '')));

function Num({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-baseline gap-2 text-[13px] text-muted-foreground">
        {label}
        {hint && <span className="text-[11.5px] text-faint">{hint}</span>}
      </label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
    </div>
  );
}

export default function AbTestTool() {
  const [f, setF] = useSaved<Form>('form', EMPTY, isForm);
  const set = (k: keyof Form) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const conf = Number(f.conf);

  const filled = [f.av, f.ac, f.bv, f.bc].every((x) => x.trim() !== '');
  const res = useMemo(() => (filled ? abTest({ visitors: num(f.av), conversions: num(f.ac) }, { visitors: num(f.bv), conversions: num(f.bc) }, conf) : null), [f.av, f.ac, f.bv, f.bc, conf, filled]);
  const n = useMemo(() => {
    const b = num(f.base) / 100;
    const l = num(f.lift) / 100;
    return Number.isFinite(b) && Number.isFinite(l) ? sampleSize(b, l, conf, Number(f.power)) : null;
  }, [f.base, f.lift, f.power, conf]);

  const summary = res && !('error' in res)
    ? [
        `A: ${pct(res.rateA)} (${f.ac} of ${f.av})`,
        `B: ${pct(res.rateB)} (${f.bc} of ${f.bv})`,
        `Difference (B minus A): ${sgn(res.diff)} percentage points`,
        res.lift === null ? '' : `Relative change: ${sgn(res.lift, 1)}%`,
        `z = ${res.z.toFixed(3)}, two-sided p = ${res.p < 0.0001 ? '< 0.0001' : res.p.toFixed(4)}`,
        `${Math.round(conf * 100)}% confidence interval for the difference: ${sgn(res.ciLow)} to ${sgn(res.ciHigh)} percentage points`,
        res.significant ? `p is below ${(1 - conf).toFixed(2)}: the difference is statistically significant at ${Math.round(conf * 100)}%.` : `p is not below ${(1 - conf).toFixed(2)}: not statistically significant at ${Math.round(conf * 100)}%.`,
      ]
        .filter(Boolean)
        .join('\n')
    : '';
  useToolRun(summary || null);

  return (
    <>
      <ToolBar onExample={() => setF(EXAMPLE)}>
        <select value={f.conf} onChange={(e) => set('conf')(e.target.value)} aria-label="Confidence level" className="h-8 rounded-md border bg-background px-2 text-[13px]">
          <option value="0.9">90% confidence</option>
          <option value="0.95">95% confidence</option>
          <option value="0.99">99% confidence</option>
        </select>
      </ToolBar>
      <div className="tool-panes">
        <Panel title="results">
          <div className="grid grid-cols-2 gap-3 p-4">
            <Num id="ab-av" label="A visitors" value={f.av} onChange={set('av')} hint="control" />
            <Num id="ab-ac" label="A conversions" value={f.ac} onChange={set('ac')} />
            <Num id="ab-bv" label="B visitors" value={f.bv} onChange={set('bv')} hint="variant" />
            <Num id="ab-bc" label="B conversions" value={f.bc} onChange={set('bc')} />
          </div>
        </Panel>
        <Panel title="summary" actions={<OutputActions text={summary} fileName="ab-test.txt" mime="text/plain" />}>
          <pre className="whitespace-pre-wrap p-4 font-mono text-[12.5px] leading-relaxed" aria-label="Summary">
            {summary || 'Enter visitors and conversions for both variants.'}
          </pre>
        </Panel>
      </div>
      <div className="border-t">
        {res && 'error' in res && (
          <StatusLine tone="error" label="Error">
            {res.error}
          </StatusLine>
        )}
        {res && !('error' in res) && res.smallCounts && (
          <StatusLine tone="warn" label="Warning">
            One of the four counts (conversions or non-conversions in A or B) is under 10. The normal approximation behind this test is rough with counts that small.
          </StatusLine>
        )}
        {res && !('error' in res) && (
          <StatusLine tone="muted" label="Note">
            Pick the sample size and the confidence level before the test, and read the result once it is reached. Checking early and stopping when p dips under the line makes false positives more likely.
          </StatusLine>
        )}
      </div>
      <div className="border-t">
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <Num id="ab-base" label="Baseline conversion rate (%)" value={f.base} onChange={set('base')} hint="e.g. 5" />
          <Num id="ab-lift" label="Smallest relative lift to detect (%)" value={f.lift} onChange={set('lift')} hint="e.g. 20" />
          <div className="space-y-1">
            <label htmlFor="ab-power" className="text-[13px] text-muted-foreground">
              Power
            </label>
            <select id="ab-power" value={f.power} onChange={(e) => set('power')(e.target.value)} className="h-8 w-full rounded-md border bg-background px-2 text-[13px]">
              <option value="0.8">80%</option>
              <option value="0.9">90%</option>
            </select>
          </div>
        </div>
        <p className="px-4 pb-3 text-[13px]" aria-live="polite">
          {n === null ? <span className="text-faint">Enter a baseline rate and a lift to see the visitors needed in each variant.</span> : <>About <strong>{n.toLocaleString('en-US')}</strong> visitors in each variant, at {Math.round(conf * 100)}% confidence and {Math.round(Number(f.power) * 100)}% power, two-sided.</>}
        </p>
        <p className="px-4 pb-3 text-[12px] text-faint">
          Two-proportion z-test with the pooled standard error for the p-value, and the unpooled standard error for the interval. It assumes independent visitors and a fixed sample size, and it does not adjust for several variants or repeated looks. Runs in your browser; nothing is uploaded.
        </p>
      </div>
    </>
  );
}
