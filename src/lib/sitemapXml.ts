/**
 * Build and check XML sitemaps (sitemaps.org protocol).
 * Input is a plain list of URLs, one per line, each with an optional date after it.
 */

export const MAX_URLS = 50_000;
export const MAX_BYTES = 52_428_800;
export const FREQS = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'] as const;

export interface Entry {
  loc: string;
  lastmod: string;
}

export interface Options {
  /** 'none', 'each' (use the date typed after a URL) or a fixed date YYYY-MM-DD for all. */
  lastmod: string;
  changefreq: string;
  priority: string;
}

export const DEFAULT_OPTIONS: Options = { lastmod: 'each', changefreq: '', priority: '' };

export type Level = 'error' | 'warn' | 'note';
export interface Problem {
  level: Level;
  message: string;
}

export const EXAMPLE_URLS =
  'https://example.com/\nhttps://example.com/pricing 2026-11-20\nhttps://example.com/blog/launch-notes 2026-12-01\nhttps://example.com/contact';

const DATE_RE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

/** Valid W3C datetime as the protocol allows it: a date, or a date with time and zone. */
export function isLastmod(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** Absolute http(s) URL with non-ASCII characters and spaces percent-encoded, or null. */
export function cleanUrl(raw: string): string | null {
  const t = raw.trim();
  if (!/^https?:\/\//i.test(t)) return null;
  try {
    return new URL(t).href;
  } catch {
    return null;
  }
}

/** One URL per line. An optional date can follow the URL after a space, tab or comma. Blank lines and # comments are skipped. */
export function parseUrlList(text: string): { entries: Entry[]; skipped: { line: number; text: string }[]; duplicates: number } {
  const entries: Entry[] = [];
  const skipped: { line: number; text: string }[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const [u, d = ''] = line.split(/[\s,]+/, 2);
    const loc = cleanUrl(u);
    if (!loc) {
      skipped.push({ line: i + 1, text: line.slice(0, 80) });
      return;
    }
    if (seen.has(loc)) {
      duplicates++;
      return;
    }
    seen.add(loc);
    entries.push({ loc, lastmod: isLastmod(d) ? d : '' });
  });
  return { entries, skipped, duplicates };
}

function urlBlock(e: Entry, o: Options): string {
  const lm = o.lastmod === 'none' ? '' : o.lastmod === 'each' ? e.lastmod : o.lastmod;
  let s = `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n`;
  if (lm) s += `    <lastmod>${lm}</lastmod>\n`;
  if (o.changefreq) s += `    <changefreq>${o.changefreq}</changefreq>\n`;
  if (o.priority) s += `    <priority>${o.priority}</priority>\n`;
  return s + '  </url>\n';
}

/** Split into files of at most MAX_URLS each. */
export function buildSitemaps(entries: Entry[], o: Options): string[] {
  if (!entries.length) return [];
  const out: string[] = [];
  for (let i = 0; i < entries.length; i += MAX_URLS) {
    out.push(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        entries.slice(i, i + MAX_URLS).map((e) => urlBlock(e, o)).join('') +
        '</urlset>\n',
    );
  }
  return out;
}

/** A sitemap index file that points at the given sitemap URLs. */
export function buildSitemapIndex(urls: string[], lastmod: string): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <sitemap>\n    <loc>${escapeXml(u)}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}  </sitemap>\n`).join('') +
    '</sitemapindex>\n'
  );
}

const unescapeXml = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const tag = (block: string, name: string): string | null => {
  const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : null;
};

export interface Check {
  problems: Problem[];
  urls: number;
  kind: 'urlset' | 'sitemapindex' | 'unknown';
}

/** Check a sitemap or sitemap index file against the protocol's limits and field rules. */
export function checkSitemap(xml: string): Check {
  const problems: Problem[] = [];
  const add = (level: Level, message: string) => problems.push({ level, message });
  const text = xml.replace(/^\uFEFF/, '');
  if (!text.trim()) return { problems: [{ level: 'error', message: 'Nothing to check. Paste a sitemap.xml file.' }], urls: 0, kind: 'unknown' };

  const kind = /<urlset[\s>]/.test(text) ? 'urlset' : /<sitemapindex[\s>]/.test(text) ? 'sitemapindex' : 'unknown';
  if (kind === 'unknown') {
    add('error', 'The root element must be <urlset> (a sitemap) or <sitemapindex> (an index of sitemaps).');
    return { problems, urls: 0, kind };
  }
  if (!text.includes('http://www.sitemaps.org/schemas/sitemap/0.9')) add('warn', 'The namespace http://www.sitemaps.org/schemas/sitemap/0.9 is missing from the root element.');
  if (!/^\s*<\?xml[^>]*encoding=["']UTF-8["']/i.test(text)) add('note', 'No XML declaration with UTF-8 encoding at the top. The file must be UTF-8.');
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_BYTES) add('error', `The file is ${(bytes / 1048576).toFixed(1)} MB uncompressed. The limit is 50 MB.`);

  const item = kind === 'urlset' ? 'url' : 'sitemap';
  const blocks = [...text.matchAll(new RegExp(`<${item}>([\\s\\S]*?)</${item}>`, 'g'))].map((m) => m[1]);
  if (!blocks.length) add('error', `No <${item}> entries found.`);
  if (blocks.length > MAX_URLS) add('error', `${blocks.length.toLocaleString('en-US')} entries. The limit is ${MAX_URLS.toLocaleString('en-US')} per file; split it and list the files in a sitemap index.`);

  const seen = new Set<string>();
  const hosts = new Set<string>();
  let bad = 0;
  blocks.forEach((b, i) => {
    const n = i + 1;
    const raw = tag(b, 'loc');
    if (raw === null || !raw) {
      add('error', `Entry ${n}: <loc> is missing.`);
      return;
    }
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(raw)) add('error', `Entry ${n}: an & in the URL is not escaped. Write &amp; in XML.`);
    const loc = unescapeXml(raw);
    if (loc.length > 2048) add('error', `Entry ${n}: the URL is longer than 2,048 characters.`);
    if (/[^\x21-\x7e]/.test(loc)) add('warn', `Entry ${n}: the URL has spaces or non-ASCII characters. Percent-encode them.`);
    const abs = cleanUrl(loc);
    if (!abs) {
      if (bad++ < 5) add('error', `Entry ${n}: <loc> is not an absolute http or https URL: ${loc.slice(0, 60)}`);
    } else {
      hosts.add(new URL(abs).host);
      if (seen.has(loc)) add('warn', `Entry ${n}: ${loc.slice(0, 60)} is listed more than once.`);
      seen.add(loc);
    }
    const lm = tag(b, 'lastmod');
    if (lm !== null && !isLastmod(lm)) add('error', `Entry ${n}: <lastmod> "${lm.slice(0, 30)}" is not a valid W3C date (use YYYY-MM-DD).`);
    if (kind === 'urlset') {
      const cf = tag(b, 'changefreq');
      if (cf !== null && !(FREQS as readonly string[]).includes(cf)) add('error', `Entry ${n}: <changefreq> "${cf.slice(0, 20)}" must be one of ${FREQS.join(', ')}.`);
      const pr = tag(b, 'priority');
      if (pr !== null && !(/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(pr))) add('error', `Entry ${n}: <priority> "${pr.slice(0, 10)}" must be a number from 0.0 to 1.0.`);
    }
  });
  if (bad > 5) add('error', `${bad - 5} more entries have a <loc> that is not an absolute URL.`);
  if (hosts.size > 1) add('warn', `The file lists URLs on ${hosts.size} hosts (${[...hosts].slice(0, 3).join(', ')}). A sitemap should only list URLs on the host that serves it, unless the other hosts are verified in Search Console.`);
  if (kind === 'urlset' && blocks.length && !blocks.some((b) => tag(b, 'lastmod'))) add('note', 'No <lastmod> dates. They are optional, and only useful when they are accurate.');
  if (kind === 'urlset' && blocks.some((b) => tag(b, 'priority') !== null || tag(b, 'changefreq') !== null)) {
    add('note', '<priority> and <changefreq> are allowed, but Google says it ignores them.');
  }
  return { problems, urls: blocks.length, kind };
}
