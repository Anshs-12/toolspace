/** Build, read and check SPF and DMARC TXT records. Rules follow RFC 7208 (SPF) and RFC 7489 (DMARC). */

export type Level = 'error' | 'warn' | 'note';
export interface Finding {
  level: Level;
  message: string;
}

/* ---------- SPF ---------- */

export type AllQualifier = '-all' | '~all' | '?all' | '+all' | '';
export interface SpfForm {
  includes: string; // one per line
  ips: string; // ip4 / ip6, one per line
  mx: boolean;
  a: boolean;
  all: AllQualifier;
  /** Other terms read from a pasted record (exists, ptr, redirect, exp). Kept as they were. */
  extra: string;
}
export const SPF_EMPTY: SpfForm = { includes: '', ips: '', mx: false, a: false, all: '~all', extra: '' };
export const SPF_EXAMPLE: SpfForm = { includes: '_spf.google.com\nspf.mailprovider.example', ips: '203.0.113.10\n2001:db8::/32', mx: true, a: false, all: '~all', extra: '' };

const lines = (s: string) =>
  s
    .split(/[\r\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);

const isV6 = (s: string) => s.includes(':');

export function buildSpf(f: SpfForm): string {
  const terms = ['v=spf1'];
  if (f.mx) terms.push('mx');
  if (f.a) terms.push('a');
  for (const ip of lines(f.ips)) {
    const bare = ip.replace(/^ip[46]:/i, '');
    terms.push(`${isV6(bare) ? 'ip6' : 'ip4'}:${bare}`);
  }
  for (const inc of lines(f.includes)) terms.push(`include:${inc.replace(/^include:/i, '')}`);
  terms.push(...f.extra.split(/\s+/).filter(Boolean));
  if (f.all) terms.push(f.all);
  return terms.join(' ');
}

/** Read a record back into the form. Mechanisms the form has no field for are kept in `rest`. */
export function readSpf(text: string): { form: SpfForm; rest: string[] } | null {
  const t = text.replace(/^\s*"|"\s*$/g, '').replace(/"\s+"/g, '').trim();
  const terms = t.split(/\s+/).filter(Boolean);
  if (!terms.length || terms[0].toLowerCase() !== 'v=spf1') return null;
  const form: SpfForm = { includes: '', ips: '', mx: false, a: false, all: '', extra: '' };
  const inc: string[] = [];
  const ips: string[] = [];
  const rest: string[] = [];
  for (const term of terms.slice(1)) {
    const l = term.toLowerCase();
    if (l === 'mx' || l === '+mx') form.mx = true;
    else if (l === 'a' || l === '+a') form.a = true;
    else if (/^[+\-~?]?all$/.test(l)) form.all = (l.replace('+', '') === 'all' ? '+all' : (l as AllQualifier)) as AllQualifier;
    else if (l.startsWith('include:')) inc.push(term.slice(8));
    else if (/^ip[46]:/.test(l)) ips.push(term.slice(4));
    else rest.push(term);
  }
  form.includes = inc.join('\n');
  form.ips = ips.join('\n');
  form.extra = rest.join(' ');
  return { form, rest };
}

const DNS_TERMS = /^[+\-~?]?(include|a|mx|ptr|exists)([:/]|$)/i;

export function checkSpf(text: string): Finding[] {
  const f: Finding[] = [];
  const raw = text.replace(/^\s*"|"\s*$/g, '').replace(/"\s+"/g, '').trim();
  if (!raw) return f;
  const terms = raw.split(/\s+/);
  if (terms[0].toLowerCase() !== 'v=spf1') {
    f.push({ level: 'error', message: 'An SPF record must start with v=spf1.' });
    return f;
  }
  const body = terms.slice(1);
  let lookups = 0;
  let allAt = -1;
  let hasRedirect = false;
  body.forEach((term, i) => {
    const l = term.toLowerCase();
    if (/^[+\-~?]?all$/.test(l)) {
      if (allAt < 0) allAt = i;
      return;
    }
    if (l.startsWith('redirect=')) {
      hasRedirect = true;
      lookups++;
      return;
    }
    if (l.startsWith('exp=')) return;
    if (DNS_TERMS.test(term)) lookups++;
    if (/^[+\-~?]?ptr/.test(l)) f.push({ level: 'warn', message: 'ptr is marked "do not use" in RFC 7208. It is slow and unreliable. List the IP ranges or use include instead.' });
    const ip = /^[+\-~?]?ip([46]):(.+)$/i.exec(term);
    if (ip) {
      const v = ip[2];
      const ok = ip[1] === '4' ? /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(v) && v.split('/')[0].split('.').every((n) => Number(n) <= 255) && (!v.includes('/') || Number(v.split('/')[1]) <= 32) : /^[0-9a-f:.]+(\/\d{1,3})?$/i.test(v) && v.includes(':') && (!v.includes('/') || Number(v.split('/')[1]) <= 128);
      if (!ok) f.push({ level: 'error', message: `${term} is not a valid ip${ip[1]} range.` });
    } else if (!/^[+\-~?]?(include|a|mx|ptr|exists|ip4|ip6)([:/]|$)/i.test(term) && !/^[a-z][a-z0-9_.-]*=/i.test(term)) {
      f.push({ level: 'error', message: `${term} is not an SPF mechanism this tool knows.` });
    }
    if (/^[+\-~?]?include:?$/i.test(term)) f.push({ level: 'error', message: 'include needs a domain, like include:_spf.example.com.' });
  });
  if (allAt >= 0 && allAt < body.length - 1) f.push({ level: 'warn', message: 'Terms after "all" are never checked. RFC 7208 says anything after all MUST be ignored.' });
  if (allAt >= 0 && hasRedirect) f.push({ level: 'warn', message: 'redirect is ignored when the record also has an all mechanism.' });
  if (allAt >= 0) {
    const a = body[allAt].toLowerCase();
    if (a === 'all' || a === '+all') f.push({ level: 'warn', message: '+all lets any server send as your domain. It makes the record pointless.' });
    else if (a === '?all') f.push({ level: 'note', message: '?all says neutral: no statement about other servers. Most senders use ~all or -all.' });
  } else if (!hasRedirect) {
    f.push({ level: 'note', message: 'No all mechanism. Without one, servers you did not list get a neutral result. Most records end with ~all or -all.' });
  }
  if (lookups > 10) f.push({ level: 'error', message: `${lookups} terms here cause a DNS lookup (include, a, mx, ptr, exists, redirect). RFC 7208 limits SPF to 10, and over that the result is permerror.` });
  else if (lookups > 0) f.push({ level: 'note', message: `${lookups} of the 10 allowed DNS lookups used by this record alone. Each included domain adds its own lookups, which this tool cannot see.` });
  if (raw.length > 255) f.push({ level: 'note', message: 'The record is over 255 characters. DNS strings stop at 255, so split it into several quoted strings in one TXT record. Many DNS panels do this for you.' });
  if (!f.some((x) => x.level !== 'note')) f.unshift({ level: 'note', message: 'No errors or warnings in the record text.' });
  return f;
}

/* ---------- DMARC ---------- */

export interface DmarcForm {
  p: 'none' | 'quarantine' | 'reject';
  sp: '' | 'none' | 'quarantine' | 'reject';
  pct: string;
  rua: string; // addresses, one per line
  ruf: string;
  adkim: '' | 'r' | 's';
  aspf: '' | 'r' | 's';
  fo: string;
  ri: string;
}
export const DMARC_EMPTY: DmarcForm = { p: 'none', sp: '', pct: '', rua: '', ruf: '', adkim: '', aspf: '', fo: '', ri: '' };
export const DMARC_EXAMPLE: DmarcForm = { p: 'quarantine', sp: '', pct: '25', rua: 'dmarc-reports@example.com', ruf: '', adkim: '', aspf: '', fo: '', ri: '' };

const uri = (a: string) => (/^[a-z][a-z0-9+.-]*:/i.test(a) ? a : `mailto:${a}`);

export function buildDmarc(d: DmarcForm): string {
  const parts = ['v=DMARC1', `p=${d.p}`];
  if (d.sp) parts.push(`sp=${d.sp}`);
  if (d.pct.trim() !== '') parts.push(`pct=${d.pct.trim()}`);
  const rua = lines(d.rua).map(uri);
  const ruf = lines(d.ruf).map(uri);
  if (rua.length) parts.push(`rua=${rua.join(',')}`);
  if (ruf.length) parts.push(`ruf=${ruf.join(',')}`);
  if (d.adkim) parts.push(`adkim=${d.adkim}`);
  if (d.aspf) parts.push(`aspf=${d.aspf}`);
  if (d.fo.trim()) parts.push(`fo=${d.fo.trim()}`);
  if (d.ri.trim()) parts.push(`ri=${d.ri.trim()}`);
  return parts.join('; ');
}

function tags(text: string): { k: string; v: string }[] {
  return text
    .replace(/^\s*"|"\s*$/g, '')
    .replace(/"\s+"/g, '')
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const i = x.indexOf('=');
      return i < 0 ? { k: x.toLowerCase(), v: '' } : { k: x.slice(0, i).trim().toLowerCase(), v: x.slice(i + 1).trim() };
    });
}

export function readDmarc(text: string): DmarcForm | null {
  const t = tags(text);
  if (!t.length || t[0].k !== 'v' || t[0].v !== 'DMARC1') return null;
  const get = (k: string) => t.find((x) => x.k === k)?.v ?? '';
  const pol = (v: string, allowEmpty: boolean) => (['none', 'quarantine', 'reject'].includes(v.toLowerCase()) ? v.toLowerCase() : allowEmpty ? '' : 'none');
  return {
    p: pol(get('p'), false) as DmarcForm['p'],
    sp: pol(get('sp'), true) as DmarcForm['sp'],
    pct: get('pct'),
    rua: get('rua').split(',').map((x) => x.trim().replace(/^mailto:/i, '')).filter(Boolean).join('\n'),
    ruf: get('ruf').split(',').map((x) => x.trim().replace(/^mailto:/i, '')).filter(Boolean).join('\n'),
    adkim: (['r', 's'].includes(get('adkim').toLowerCase()) ? get('adkim').toLowerCase() : '') as DmarcForm['adkim'],
    aspf: (['r', 's'].includes(get('aspf').toLowerCase()) ? get('aspf').toLowerCase() : '') as DmarcForm['aspf'],
    fo: get('fo'),
    ri: get('ri'),
  };
}

const KNOWN_TAGS = ['v', 'p', 'sp', 'pct', 'rua', 'ruf', 'adkim', 'aspf', 'fo', 'ri', 'rf'];

export function checkDmarc(text: string): Finding[] {
  const f: Finding[] = [];
  const t = tags(text);
  if (!t.length) return f;
  if (t[0].k !== 'v' || t[0].v !== 'DMARC1') {
    f.push({ level: 'error', message: 'A DMARC record must start with v=DMARC1, and the value must match exactly. Otherwise receivers ignore the whole record.' });
    return f;
  }
  const get = (k: string) => t.find((x) => x.k === k)?.v;
  const p = get('p');
  if (p === undefined) f.push({ level: 'error', message: 'p is required. Add p=none, p=quarantine or p=reject.' });
  else if (!['none', 'quarantine', 'reject'].includes(p.toLowerCase())) f.push({ level: 'error', message: `p=${p} is not a valid policy. Use none, quarantine or reject.` });
  else if (p.toLowerCase() === 'none') f.push({ level: 'note', message: 'p=none asks receivers to take no action. It is what people use to collect reports first. It does not protect your domain from spoofing yet.' });
  const sp = get('sp');
  if (sp !== undefined && !['none', 'quarantine', 'reject'].includes(sp.toLowerCase())) f.push({ level: 'error', message: `sp=${sp} is not a valid policy. Use none, quarantine or reject.` });
  const pct = get('pct');
  if (pct !== undefined) {
    if (!/^\d+$/.test(pct) || Number(pct) > 100) f.push({ level: 'error', message: 'pct must be a whole number from 0 to 100.' });
    else if (Number(pct) < 100) f.push({ level: 'note', message: `pct=${pct} applies the policy to ${pct}% of mail that fails. RFC 7489 describes pct as a way to roll enforcement out slowly.` });
  }
  for (const k of ['adkim', 'aspf']) {
    const v = get(k);
    if (v !== undefined && !['r', 's'].includes(v.toLowerCase())) f.push({ level: 'error', message: `${k} must be r (relaxed) or s (strict).` });
  }
  for (const k of ['rua', 'ruf']) {
    const v = get(k);
    if (v === undefined) continue;
    for (const a of v.split(',').map((x) => x.trim()).filter(Boolean)) {
      if (!/^mailto:[^@\s]+@[^@\s]+\.[^@\s]+/i.test(a)) f.push({ level: 'warn', message: `${k} should be a mailto: address. "${a}" is not. RFC 7489 requires receivers to support mailto: and says unsupported URIs are ignored.` });
    }
  }
  if (get('rua') === undefined) f.push({ level: 'note', message: 'No rua. Without it receivers do not send aggregate reports, so you will not see who sends as your domain.' });
  if (get('fo') !== undefined && get('ruf') === undefined) f.push({ level: 'warn', message: 'fo is ignored when there is no ruf address.' });
  const ri = get('ri');
  if (ri !== undefined && !/^\d+$/.test(ri)) f.push({ level: 'error', message: 'ri must be a number of seconds.' });
  for (const x of t) if (!KNOWN_TAGS.includes(x.k)) f.push({ level: 'note', message: `Tag "${x.k}" is not one this tool knows. Receivers ignore unknown tags.` });
  if (!f.some((x) => x.level !== 'note')) f.unshift({ level: 'note', message: 'No errors or warnings in the record text.' });
  return f;
}

export const spfHost = (domain: string) => (domain.trim() ? domain.trim() : 'example.com');
export function dnsLine(kind: 'spf' | 'dmarc', domain: string, record: string): string {
  if (!record) return '';
  const d = spfHost(domain);
  return kind === 'spf' ? `${d}.  TXT  "${record}"` : `_dmarc.${d}.  TXT  "${record}"`;
}
