import { useMemo } from 'react';
import { breakEven, churn, isErr, ltv, margin, recurring, runway } from '@/lib/startupMetrics';
import { StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const KEYS = ['cash', 'rev', 'cost', 'cust', 'pay', 'start', 'lost', 'arpa', 'gm', 'ch', 'cac', 'fixed', 'price', 'var', 'mrev', 'mcost'] as const;
type Key = (typeof KEYS)[number];
type Form = Record<Key, string>;
const EMPTY = Object.fromEntries(KEYS.map((k) => [k, ''])) as Form;
const EXAMPLE: Form = { cash: '120000', rev: '10000', cost: '20000', cust: '200', pay: '49', start: '1000', lost: '50', arpa: '100', gm: '25', ch: '5', cac: '100', fixed: '10000', price: '50', var: '30', mrev: '100', mcost: '70' };
const isForm = (v: unknown) => !!v && KEYS.every((k) => typeof (v as Form)[k] === 'string');

const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const n = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '')));
const money = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
const mo = (x: number) => `${x.toLocaleString('en-US', { maximumFractionDigits: 1 })} months`;
const pc = (x: number) => `${x.toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;

function Card({ title, formula, children }: { title: string; formula: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border p-4" aria-label={title}>
      <h2 className="text-[15px] font-medium">{title}</h2>
      <p className="mb-3 mt-0.5 font-mono text-[11.5px] text-faint">{formula}</p>
      {children}
    </section>
  );
}
function Out({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t py-1.5 text-[13px] first:border-t-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-mono">{value}</span>
    </div>
  );
}

export default function StartupMetricsTool() {
  const [f, setF] = useSaved<Form>('form', EMPTY, isForm);
  const has = (...k: Key[]) => k.every((x) => f[x].trim() !== '');
  const set = (k: Key) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const Inp = ({ k, label, hint }: { k: Key; label: string; hint?: string }) => (
    <div className="space-y-1">
      <label htmlFor={`sm-${k}`} className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        {label}
        {hint && <span className="text-[11px] text-faint">{hint}</span>}
      </label>
      <input id={`sm-${k}`} value={f[k]} onChange={set(k)} inputMode="decimal" autoComplete="off" className={inputClass} />
    </div>
  );

  const rw = useMemo(() => (has('cash', 'rev', 'cost') ? runway(n(f.cash), n(f.rev), n(f.cost)) : null), [f.cash, f.rev, f.cost]); // eslint-disable-line react-hooks/exhaustive-deps
  const rc = useMemo(() => (has('cust', 'pay') ? recurring(n(f.cust), n(f.pay)) : null), [f.cust, f.pay]); // eslint-disable-line react-hooks/exhaustive-deps
  const ch = useMemo(() => (has('start', 'lost') ? churn(n(f.start), n(f.lost)) : null), [f.start, f.lost]); // eslint-disable-line react-hooks/exhaustive-deps
  const lv = useMemo(() => (has('arpa', 'gm', 'ch') ? ltv(n(f.arpa), n(f.gm), n(f.ch), f.cac.trim() === '' ? null : n(f.cac)) : null), [f.arpa, f.gm, f.ch, f.cac]); // eslint-disable-line react-hooks/exhaustive-deps
  const be = useMemo(() => (has('fixed', 'price', 'var') ? breakEven(n(f.fixed), n(f.price), n(f.var)) : null), [f.fixed, f.price, f.var]); // eslint-disable-line react-hooks/exhaustive-deps
  const mg = useMemo(() => (has('mrev', 'mcost') ? margin(n(f.mrev), n(f.mcost)) : null), [f.mrev, f.mcost]); // eslint-disable-line react-hooks/exhaustive-deps
  useToolRun(KEYS.some((k) => f[k].trim()) ? KEYS.map((k) => f[k]).join('|') : null);

  const err = (r: unknown) => (r && isErr(r as never) ? <p className="text-[13px] text-del">{(r as { error: string }).error}</p> : null);
  const hint = <p className="text-[12.5px] text-faint">Fill the fields to see the result.</p>;

  return (
    <>
      <ToolBar onExample={() => setF(EXAMPLE)} />
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <Card title="Runway and burn" formula="net burn = costs - revenue · runway = cash / net burn">
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Inp k="cash" label="Cash in bank" />
            <Inp k="rev" label="Monthly revenue" />
            <Inp k="cost" label="Monthly costs" />
          </div>
          {!rw ? hint : isErr(rw) ? err(rw) : (
            <>
              <Out label="Gross burn per month" value={money(rw.grossBurn)} />
              <Out label="Net burn per month" value={rw.netBurn <= 0 ? `${money(-rw.netBurn)} surplus` : money(rw.netBurn)} />
              <Out label="Runway" value={rw.months === null ? 'revenue covers costs' : mo(rw.months)} />
            </>
          )}
        </Card>
        <Card title="MRR and ARR" formula="MRR = customers x average monthly payment · ARR = MRR x 12">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Inp k="cust" label="Paying customers" />
            <Inp k="pay" label="Average monthly payment" />
          </div>
          {!rc ? hint : isErr(rc) ? err(rc) : (
            <>
              <Out label="MRR" value={money(rc.mrr)} />
              <Out label="ARR" value={money(rc.arr)} />
            </>
          )}
        </Card>
        <Card title="Churn" formula="monthly churn = lost / starting customers · annual = 1 - (1 - monthly)^12">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Inp k="start" label="Customers at month start" />
            <Inp k="lost" label="Customers lost in the month" />
          </div>
          {!ch ? hint : isErr(ch) ? err(ch) : (
            <>
              <Out label="Monthly churn" value={pc(ch.monthly * 100)} />
              <Out label="Share of a group gone after 12 months" value={pc(ch.annual * 100)} />
              <Out label="Average customer lifetime" value={ch.lifetimeMonths === null ? 'no churn, no estimate' : mo(ch.lifetimeMonths)} />
            </>
          )}
        </Card>
        <Card title="Customer lifetime value" formula="LTV = monthly revenue x gross margin / monthly churn · payback = CAC / monthly gross profit">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Inp k="arpa" label="Monthly revenue per customer" />
            <Inp k="gm" label="Gross margin %" />
            <Inp k="ch" label="Monthly churn %" />
            <Inp k="cac" label="Cost to win a customer" hint="optional" />
          </div>
          {!lv ? hint : isErr(lv) ? err(lv) : (
            <>
              <Out label="Gross profit per customer per month" value={money(lv.monthlyProfit)} />
              <Out label="LTV" value={lv.ltv === null ? 'not defined with zero churn' : money(lv.ltv)} />
              {f.cac.trim() !== '' && <Out label="Payback on acquisition cost" value={lv.paybackMonths === null ? 'not defined' : mo(lv.paybackMonths)} />}
              {f.cac.trim() !== '' && <Out label="LTV to acquisition cost" value={lv.ltvToCac === null ? 'not defined' : `${lv.ltvToCac.toLocaleString('en-US', { maximumFractionDigits: 2 })} to 1`} />}
            </>
          )}
        </Card>
        <Card title="Break-even" formula="units = fixed costs / (price - variable cost per unit)">
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Inp k="fixed" label="Fixed costs" />
            <Inp k="price" label="Price per unit" />
            <Inp k="var" label="Variable cost per unit" />
          </div>
          {!be ? hint : isErr(be) ? err(be) : (
            <>
              <Out label="Contribution per unit" value={money(be.unitContribution)} />
              <Out label="Break-even units" value={Math.ceil(be.units - 1e-9).toLocaleString('en-US')} />
              <Out label="Break-even revenue" value={money(be.revenue)} />
            </>
          )}
        </Card>
        <Card title="Margin and markup" formula="margin = (revenue - cost) / revenue · markup = (revenue - cost) / cost">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Inp k="mrev" label="Revenue or price" />
            <Inp k="mcost" label="Cost" />
          </div>
          {!mg ? hint : isErr(mg) ? err(mg) : (
            <>
              <Out label="Profit" value={money(mg.profit)} />
              <Out label="Margin" value={pc(mg.marginPct)} />
              <Out label="Markup" value={mg.markupPct === null ? 'not defined with zero cost' : pc(mg.markupPct)} />
            </>
          )}
        </Card>
      </div>
      <StatusLine tone="muted" label="Note">
        These are simple formulas that assume today's numbers stay constant. Runway ignores growth, seasonality and fundraising. LTV uses a constant churn rate and no discounting. Use any currency, but use the same one in every field. Runs in your browser; nothing is uploaded.
      </StatusLine>
    </>
  );
}
