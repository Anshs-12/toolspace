/** Add UTM campaign parameters to URLs, read them back, and flag common naming mistakes. */

export const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content'] as const;
export type Key = (typeof KEYS)[number];
export type Params = Record<Key, string>;
export const EMPTY: Params = { utm_source: '', utm_medium: '', utm_campaign: '', utm_id: '', utm_term: '', utm_content: '' };

export type Spaces = 'encode' | 'dash' | 'underscore';
export interface Options {
  lowercase: boolean;
  spaces: Spaces;
}
export const DEFAULT_OPTIONS: Options = { lowercase: true, spaces: 'dash' };

export const EXAMPLE_URLS = 'https://example.com/pricing\nhttps://example.com/blog/launch-notes#signup';
export const EXAMPLE: Params = { utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'spring_sale', utm_id: '', utm_term: '', utm_content: 'top_link' };

export function cleanValue(v: string, o: Options): string {
  let s = v.trim().replace(/\s+/g, ' ');
  if (o.lowercase) s = s.toLowerCase();
  if (o.spaces === 'dash') s = s.replace(/ /g, '-');
  else if (o.spaces === 'underscore') s = s.replace(/ /g, '_');
  return s;
}

const enc = encodeURIComponent;

/** The URL with the filled parameters added. Other query parameters and the #fragment stay as they were. */
export function tagUrl(raw: string, p: Params, o: Options): { url: string; error: string } {
  const t = raw.trim();
  if (!t) return { url: '', error: '' };
  if (!/^https?:\/\//i.test(t)) return { url: '', error: 'Start the URL with http:// or https://.' };
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return { url: '', error: 'This is not a valid URL.' };
  }
  const keep = u.search
    .replace(/^\?/, '')
    .split('&')
    .filter((x) => x && !(KEYS as readonly string[]).includes(decodeURIComponent(x.split('=')[0].replace(/\+/g, ' '))));
  const add = KEYS.filter((k) => cleanValue(p[k], o)).map((k) => `${k}=${enc(cleanValue(p[k], o))}`);
  const query = [...keep, ...add].join('&');
  return { url: `${u.origin}${u.pathname}${query ? `?${query}` : ''}${u.hash}`, error: '' };
}

/** One URL per line. Returns the tagged URL for each line, with an error note for lines that cannot be tagged. */
export function tagAll(text: string, p: Params, o: Options): { lines: { input: string; url: string; error: string }[]; urls: string } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((input) => ({ input, ...tagUrl(input, p, o) }));
  return { lines, urls: lines.filter((l) => l.url).map((l) => l.url).join('\n') };
}

/** The utm_ parameters found in a URL, and the URL without them. */
export function readUrl(raw: string): { params: Params; base: string } | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  const params: Params = { ...EMPTY };
  const rest = new URLSearchParams();
  u.searchParams.forEach((v, k) => {
    if ((KEYS as readonly string[]).includes(k)) params[k as Key] = v;
    else rest.append(k, v);
  });
  const q = rest.toString();
  return { params, base: `${u.origin}${u.pathname}${q ? `?${q}` : ''}${u.hash}` };
}

export interface Problem {
  level: 'warn' | 'note';
  message: string;
}

/** Naming checks on the values as typed (before cleaning), based on Google Analytics' guidance. */
export function checkParams(p: Params, o: Options): Problem[] {
  const out: Problem[] = [];
  const any = KEYS.some((k) => p[k].trim());
  if (!any) return out;
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign'] as const) {
    if (!p[k].trim()) out.push({ level: 'warn', message: `${k} is empty. Google says to always set utm_source, utm_medium and utm_campaign, and missing ones show as (not set) in reports.` });
  }
  for (const k of KEYS) {
    const v = p[k].trim();
    if (!v) continue;
    if (/[A-Z]/.test(v)) out.push({ level: 'warn', message: o.lowercase ? `${k} has capital letters. They are lowercased in the output, because values are case sensitive and "Email" and "email" show as two rows.` : `${k} has capital letters. Values are case sensitive, so "Email" and "email" show as two rows in reports.` });
    if (/\s/.test(v)) out.push({ level: 'note', message: o.spaces === 'encode' ? `${k} has spaces, written as %20 in the URL. Dashes or underscores are easier to read and match.` : `${k} has spaces, replaced in the output.` });
    if (/[&=#?]/.test(v)) out.push({ level: 'warn', message: `${k} contains & = # or ?. They are percent-encoded in the output, but check that this is what you want.` });
  }
  out.push({ level: 'note', message: 'Do not add UTM parameters to links inside your own site. They start a new session and replace the real source.' });
  return out;
}
