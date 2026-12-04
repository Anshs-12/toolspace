import { useMemo, useState } from 'react';
import { buildDmarc, buildSpf, checkDmarc, checkSpf, DMARC_EMPTY, DMARC_EXAMPLE, dnsLine, readDmarc, readSpf, SPF_EMPTY, SPF_EXAMPLE, type DmarcForm, type SpfForm } from '@/lib/mailAuth';
import { Button } from '@/components/ui/button';
import CodeEditor from './CodeEditor';
import { OutputActions, Panel, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

type Kind = 'spf' | 'dmarc';
const inputClass =
  'h-8 w-full min-w-0 rounded-md border bg-background px-2.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const areaClass =
  'min-h-[4.5rem] w-full min-w-0 rounded-md border bg-background px-2.5 py-1.5 font-mono text-[12.5px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const selectClass = 'h-8 w-full rounded-md border bg-background px-2 text-[13px]';

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-baseline gap-2 text-[13px] text-muted-foreground">
        {label}
        {hint && <span className="text-[11.5px] text-faint">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

const isSpf = (v: unknown) => !!v && typeof (v as SpfForm).includes === 'string' && typeof (v as SpfForm).extra === 'string';
const isDmarc = (v: unknown) => !!v && typeof (v as DmarcForm).rua === 'string' && typeof (v as DmarcForm).p === 'string';

export default function MailAuthTool() {
  const [kind, setKind] = useSaved<Kind>('kind', 'spf', (v) => v === 'spf' || v === 'dmarc');
  const [spf, setSpf] = useSaved<SpfForm>('spf', SPF_EMPTY, isSpf);
  const [dmarc, setDmarc] = useSaved<DmarcForm>('dmarc', DMARC_EMPTY, isDmarc);
  const [domain, setDomain] = useSaved('domain', '');
  const [paste, setPaste] = useState('');
  const [note, setNote] = useState('');

  const record = useMemo(() => (kind === 'spf' ? buildSpf(spf) : buildDmarc(dmarc)), [kind, spf, dmarc]);
  // A pasted record is checked as written; otherwise the record built from the form is checked.
  const checked = paste.trim() || record;
  const findings = useMemo(() => (kind === 'spf' ? checkSpf(checked) : checkDmarc(checked)), [kind, checked]);
  const line = dnsLine(kind, domain, record);
  useToolRun(record || null);

  const load = () => {
    if (kind === 'spf') {
      const r = readSpf(paste);
      if (!r) return setNote('That does not start with v=spf1.');
      setSpf(r.form);
      setNote(r.rest.length ? `Read into the form. Kept as written: ${r.rest.join(' ')}` : 'Read into the form.');
    } else {
      const r = readDmarc(paste);
      if (!r) return setNote('That does not start with v=DMARC1.');
      setDmarc(r);
      setNote('Read into the form.');
    }
    setPaste('');
  };
  const set = <K extends keyof SpfForm>(k: K, v: SpfForm[K]) => setSpf((x) => ({ ...x, [k]: v }));
  const setD = <K extends keyof DmarcForm>(k: K, v: DmarcForm[K]) => setDmarc((x) => ({ ...x, [k]: v }));

  return (
    <>
      <ToolBar
        onExample={() => {
          if (kind === 'spf') setSpf(SPF_EXAMPLE);
          else setDmarc(DMARC_EXAMPLE);
          setPaste('');
        }}
      >
        <div role="radiogroup" aria-label="Record type" className="flex gap-1">
          {(['spf', 'dmarc'] as Kind[]).map((k) => (
            <Button key={k} role="radio" aria-checked={kind === k} variant={kind === k ? 'default' : 'outline'} size="sm" onClick={() => { setKind(k); setPaste(''); setNote(''); }}>
              {k === 'spf' ? 'SPF' : 'DMARC'}
            </Button>
          ))}
        </div>
      </ToolBar>
      <div className="tool-panes">
        <Panel title={kind === 'spf' ? 'spf record' : 'dmarc record'}>
          <div className="space-y-2.5 p-4">
            <Field id="ma-domain" label="Your domain" hint="used only for the DNS line below">
              <input id="ma-domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" spellCheck={false} autoComplete="off" className={inputClass} />
            </Field>
            {kind === 'spf' ? (
              <>
                <Field id="ma-inc" label="Include" hint="one per line, e.g. _spf.google.com">
                  <textarea id="ma-inc" value={spf.includes} onChange={(e) => set('includes', e.target.value)} spellCheck={false} className={areaClass} />
                </Field>
                <Field id="ma-ips" label="IP addresses or ranges" hint="one per line, IPv4 or IPv6">
                  <textarea id="ma-ips" value={spf.ips} onChange={(e) => set('ips', e.target.value)} spellCheck={false} className={areaClass} />
                </Field>
                <div className="flex gap-4 text-[13px] text-muted-foreground">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={spf.mx} onChange={(e) => set('mx', e.target.checked)} /> mx (your MX hosts)
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={spf.a} onChange={(e) => set('a', e.target.checked)} /> a (your A record)
                  </label>
                </div>
                <Field id="ma-all" label="Everything else">
                  <select id="ma-all" value={spf.all} onChange={(e) => set('all', e.target.value as SpfForm['all'])} className={selectClass}>
                    <option value="-all">-all (fail)</option>
                    <option value="~all">~all (soft fail)</option>
                    <option value="?all">?all (neutral)</option>
                    <option value="+all">+all (pass, not advised)</option>
                    <option value="">leave out</option>
                  </select>
                </Field>
              </>
            ) : (
              <>
                <Field id="ma-p" label="Policy (p)">
                  <select id="ma-p" value={dmarc.p} onChange={(e) => setD('p', e.target.value as DmarcForm['p'])} className={selectClass}>
                    <option value="none">none (monitor only)</option>
                    <option value="quarantine">quarantine</option>
                    <option value="reject">reject</option>
                  </select>
                </Field>
                <Field id="ma-sp" label="Subdomain policy (sp)" hint="optional">
                  <select id="ma-sp" value={dmarc.sp} onChange={(e) => setD('sp', e.target.value as DmarcForm['sp'])} className={selectClass}>
                    <option value="">same as p</option>
                    <option value="none">none</option>
                    <option value="quarantine">quarantine</option>
                    <option value="reject">reject</option>
                  </select>
                </Field>
                <Field id="ma-pct" label="Percent (pct)" hint="0 to 100, blank means 100">
                  <input id="ma-pct" value={dmarc.pct} onChange={(e) => setD('pct', e.target.value)} inputMode="numeric" className={inputClass} />
                </Field>
                <Field id="ma-rua" label="Aggregate reports (rua)" hint="email addresses, one per line">
                  <textarea id="ma-rua" value={dmarc.rua} onChange={(e) => setD('rua', e.target.value)} spellCheck={false} className={areaClass} />
                </Field>
                <Field id="ma-ruf" label="Failure reports (ruf)" hint="optional">
                  <textarea id="ma-ruf" value={dmarc.ruf} onChange={(e) => setD('ruf', e.target.value)} spellCheck={false} className={areaClass} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field id="ma-adkim" label="DKIM alignment">
                    <select id="ma-adkim" value={dmarc.adkim} onChange={(e) => setD('adkim', e.target.value as DmarcForm['adkim'])} className={selectClass}>
                      <option value="">relaxed (default)</option>
                      <option value="s">strict</option>
                    </select>
                  </Field>
                  <Field id="ma-aspf" label="SPF alignment">
                    <select id="ma-aspf" value={dmarc.aspf} onChange={(e) => setD('aspf', e.target.value as DmarcForm['aspf'])} className={selectClass}>
                      <option value="">relaxed (default)</option>
                      <option value="s">strict</option>
                    </select>
                  </Field>
                </div>
              </>
            )}
            <div className="space-y-1 border-t pt-3">
              <label htmlFor="ma-paste" className="text-[13px] text-muted-foreground">
                Or paste a record to check it
              </label>
              <div className="flex gap-1.5">
                <input id="ma-paste" value={paste} onChange={(e) => { setPaste(e.target.value); setNote(''); }} placeholder={kind === 'spf' ? 'v=spf1 include:_spf.google.com ~all' : 'v=DMARC1; p=none; rua=mailto:you@example.com'} spellCheck={false} autoComplete="off" className={`${inputClass} font-mono`} />
                <Button variant="outline" size="sm" disabled={!paste.trim()} onClick={load}>
                  Read into form
                </Button>
              </div>
              {note && <p className="text-[12px] text-faint">{note}</p>}
            </div>
          </div>
        </Panel>
        <div className="flex min-w-0 flex-col">
          <Panel title="txt value" actions={<OutputActions text={record} fileName={kind === 'spf' ? 'spf.txt' : 'dmarc.txt'} mime="text/plain" />}>
            <CodeEditor value={record} readOnly lang={null} ariaLabel="TXT value" className="tool-editor" />
          </Panel>
          <Panel title="dns line" actions={<OutputActions text={line} fileName="dns-record.txt" mime="text/plain" />}>
            <CodeEditor value={line} readOnly lang={null} ariaLabel="DNS line" className="tool-editor" />
          </Panel>
        </div>
      </div>
      <div className="border-t">
        {paste.trim() && <StatusLine tone="muted" label="Checking">the pasted record, not the form</StatusLine>}
        {findings.map((f, i) => (
          <StatusLine key={i} tone={f.level === 'error' ? 'error' : f.level === 'warn' ? 'warn' : 'muted'} label={f.level === 'error' ? 'Error' : f.level === 'warn' ? 'Warning' : 'Note'}>
            {f.message}
          </StatusLine>
        ))}
        <p className="px-4 py-3 text-[12px] text-faint">
          The check reads the record text only. It does not look up DNS, so it cannot count the lookups inside included domains or see records you already publish. Rules follow RFC 7208 and RFC 7489. Runs in your browser; nothing is uploaded.
        </p>
      </div>
    </>
  );
    }
