/** Parse, edit, check and format a Content-Security-Policy. */

export interface Directive {
  name: string;
  values: string[];
}

export const FETCH = ['default-src', 'script-src', 'style-src', 'img-src', 'font-src', 'connect-src', 'media-src', 'object-src', 'frame-src', 'worker-src', 'manifest-src', 'child-src'] as const;
export const OTHER = ['base-uri', 'form-action', 'frame-ancestors', 'upgrade-insecure-requests', 'sandbox', 'report-uri', 'report-to'] as const;
export const KNOWN: string[] = [
  ...FETCH,
  ...OTHER,
  'script-src-elem',
  'script-src-attr',
  'style-src-elem',
  'style-src-attr',
  'prefetch-src',
  'fenced-frame-src',
  'require-trusted-types-for',
  'trusted-types',
];
const NO_VALUE = ['upgrade-insecure-requests'];
const KEYWORDS = ['self', 'none', 'unsafe-inline', 'unsafe-eval', 'strict-dynamic', 'unsafe-hashes', 'wasm-unsafe-eval', 'report-sample', 'unsafe-allow-redirects'];

/** Read a policy. A leading header name, "Content-Security-Policy:", is dropped. */
export function parsePolicy(text: string): Directive[] {
  const body = text
    .replace(/^\s*content-security-policy(-report-only)?\s*:/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return body
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [name, ...values] = p.split(' ');
      return { name: name.toLowerCase(), values };
    });
}

export function formatPolicy(ds: Directive[]): string {
  return ds.map((d) => [d.name, ...d.values].join(' ')).join('; ');
}

/** Add a source to a directive, creating the directive if needed. 'none' is dropped when a real source arrives. */
export function addSource(ds: Directive[], name: string, source: string): Directive[] {
  const n = name.trim().toLowerCase();
  const s = source.trim();
  if (!n) return ds;
  const out = ds.map((d) => ({ ...d, values: [...d.values] }));
  const hit = out.find((d) => d.name === n);
  if (!s) {
    if (!hit) out.push({ name: n, values: [] });
    return out;
  }
  if (!hit) return [...out, { name: n, values: [s] }];
  if (!hit.values.includes(s)) hit.values = [...hit.values.filter((v) => !(v === "'none'" && s !== "'none'")), s];
  return out;
}

export function removeDirective(ds: Directive[], name: string): Directive[] {
  return ds.filter((d) => d.name !== name);
}

export interface Finding {
  level: 'error' | 'warn' | 'note';
  message: string;
}

const find = (ds: Directive[], n: string) => ds.find((d) => d.name === n);

/** The directive that decides where scripts can come from, following the default-src fallback. */
const scriptSources = (ds: Directive[]) => (find(ds, 'script-src') ?? find(ds, 'default-src'))?.values ?? null;

export function checkPolicy(ds: Directive[]): Finding[] {
  const f: Finding[] = [];
  if (!ds.length) return f;
  const seen = new Set<string>();
  for (const d of ds) {
    if (seen.has(d.name)) f.push({ level: 'warn', message: `${d.name} appears more than once. Browsers use the first one and ignore the rest.` });
    seen.add(d.name);
    if (!KNOWN.includes(d.name)) f.push({ level: 'warn', message: `${d.name} is not a directive this tool knows. Check the spelling.` });
    if (NO_VALUE.includes(d.name) && d.values.length) f.push({ level: 'warn', message: `${d.name} takes no value.` });
    for (const v of d.values) {
      if (KEYWORDS.includes(v.toLowerCase())) f.push({ level: 'error', message: `${v} needs single quotes: '${v}'. Without them it is read as a host name.` });
    }
    if (d.values.includes("'none'") && d.values.length > 1) f.push({ level: 'warn', message: `${d.name} mixes 'none' with other sources. 'none' only works on its own.` });
    if (d.name === 'frame-ancestors' && d.values.some((v) => /^'(unsafe-inline|unsafe-eval)'$/.test(v))) f.push({ level: 'warn', message: 'frame-ancestors takes hosts, not script keywords.' });
  }

  const script = scriptSources(ds);
  const scriptName = find(ds, 'script-src') ? 'script-src' : 'default-src';
  if (!script) {
    f.push({ level: 'warn', message: 'No script-src or default-src. Scripts can load from anywhere.' });
  } else {
    const has = (v: string) => script.includes(v);
    const strict = has("'strict-dynamic'");
    const hashOrNonce = script.some((v) => /^'(nonce|sha256|sha384|sha512)-/.test(v));
    if (has("'unsafe-inline'") && hashOrNonce) f.push({ level: 'note', message: `${scriptName} has 'unsafe-inline' and a nonce or hash. Browsers ignore 'unsafe-inline' when a nonce or hash is present.` });
    else if (has("'unsafe-inline'")) f.push({ level: 'warn', message: `${scriptName} allows 'unsafe-inline'. MDN says to avoid it, because it defeats much of the purpose of a CSP. Use a nonce or hash instead.` });
    if (has("'unsafe-eval'")) f.push({ level: 'warn', message: `${scriptName} allows 'unsafe-eval', which lets eval() and similar run.` });
    if (script.includes('*')) f.push({ level: 'warn', message: `${scriptName} allows * (any host). Name the hosts you use.` });
    if (script.some((v) => v === 'http:' || v === 'https:' || v === 'data:')) f.push({ level: 'warn', message: `${scriptName} allows a whole scheme (${script.filter((v) => /^(https?|data):$/.test(v)).join(', ')}). That covers any host or any inline data.` });
    if (strict && script.some((v) => v === "'self'" || v === "'unsafe-inline'" || /^(\*|https?:|[a-z0-9*.-]+\.[a-z]{2,}|https?:\/\/)/i.test(v))) {
      f.push({ level: 'note', message: "With 'strict-dynamic', browsers that support it ignore host names, 'self' and 'unsafe-inline' in that directive. Only the nonce or hash counts." });
    }
    if (strict && !hashOrNonce) f.push({ level: 'warn', message: "'strict-dynamic' trusts scripts through a nonce or hash, and there is none in this directive." });
  }
  const styleSrc = (find(ds, 'style-src') ?? find(ds, 'default-src'))?.values ?? [];
  if (styleSrc.includes("'unsafe-inline'") && !styleSrc.some((v) => /^'(nonce|sha\d+)-/.test(v))) f.push({ level: 'note', message: "Styles allow 'unsafe-inline'. This is a smaller risk than for scripts, but it is still open." });

  const obj = find(ds, 'object-src') ?? find(ds, 'default-src');
  if (!obj) f.push({ level: 'warn', message: "No object-src. Plugin content is not restricted. A common choice is object-src 'none'." });
  else if (!obj.values.includes("'none'") && find(ds, 'object-src') == null) f.push({ level: 'note', message: "object-src falls back to default-src. Setting object-src 'none' is the usual choice." });
  if (!find(ds, 'base-uri')) f.push({ level: 'note', message: "No base-uri. It does not fall back to default-src. Set base-uri 'self' or 'none' so an injected <base> tag cannot redirect relative URLs." });
  if (!find(ds, 'frame-ancestors')) f.push({ level: 'note', message: "No frame-ancestors. It does not fall back to default-src. Add frame-ancestors 'none' or 'self' to control who can frame your pages." });
  if (!find(ds, 'form-action')) f.push({ level: 'note', message: 'No form-action. It does not fall back to default-src, so forms can post anywhere.' });
  if (find(ds, 'report-uri') && !find(ds, 'report-to')) f.push({ level: 'note', message: 'report-uri is the older reporting directive. MDN says report-to is meant to replace it; many sites set both.' });
  if (!f.some((x) => x.level !== 'note')) f.unshift({ level: 'note', message: 'No errors or warnings. This only checks the policy text. Test it in Report-Only mode on your real pages before you enforce it.' });
  return f;
}

export type Format = 'header' | 'report-only' | 'nginx' | 'apache' | 'headers-file';
export const FORMATS: { id: Format; label: string }[] = [
  { id: 'header', label: 'HTTP header' },
  { id: 'report-only', label: 'Report-Only header' },
  { id: 'nginx', label: 'nginx' },
  { id: 'apache', label: 'Apache' },
  { id: 'headers-file', label: '_headers file' },
];

export function formatOutput(ds: Directive[], fmt: Format): string {
  const p = formatPolicy(ds);
  if (!p) return '';
  const esc = p.replace(/"/g, '\\"');
  switch (fmt) {
    case 'header':
      return `Content-Security-Policy: ${p}`;
    case 'report-only':
      return `Content-Security-Policy-Report-Only: ${p}`;
    case 'nginx':
      return `add_header Content-Security-Policy "${esc}" always;`;
    case 'apache':
      return `Header always set Content-Security-Policy "${esc}"`;
    case 'headers-file':
      return `/*\n  Content-Security-Policy: ${p}`;
  }
}

export const PRESETS: { id: string; label: string; policy: string }[] = [
  {
    id: 'self',
    label: 'Static site, same origin only',
    policy: "default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  },
  {
    id: 'nonce',
    label: 'Nonce-based scripts',
    policy: "default-src 'self'; script-src 'nonce-REPLACE_PER_RESPONSE' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
  },
  {
    id: 'https',
    label: 'Same origin, https images',
    policy: "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'self'; upgrade-insecure-requests",
  },
];
