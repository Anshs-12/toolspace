import { describe, expect, it } from 'vitest';
import { buildSitemapIndex, buildSitemaps, checkSitemap, cleanUrl, DEFAULT_OPTIONS, escapeXml, EXAMPLE_URLS, isLastmod, MAX_URLS, parseUrlList } from './sitemapXml';

const none = { lastmod: 'none', changefreq: '', priority: '' };

describe('parseUrlList', () => {
  it('reads urls with optional dates, skips blanks, comments, bad lines and duplicates', () => {
    const r = parseUrlList('# pages\nhttps://a.com/\nhttps://a.com/x 2026-01-02\n\nhttps://a.com/x\nnot a url\nhttps://a.com/y,2026-13-40');
    expect(r.entries).toEqual([
      { loc: 'https://a.com/', lastmod: '' },
      { loc: 'https://a.com/x', lastmod: '2026-01-02' },
      { loc: 'https://a.com/y', lastmod: '' },
    ]);
    expect(r.duplicates).toBe(1);
    expect(r.skipped).toEqual([{ line: 6, text: 'not a url' }]);
  });
  it('percent-encodes spaces and non-ASCII', () => {
    expect(cleanUrl('https://a.com/caf\u00e9 x')).toBe('https://a.com/caf%C3%A9%20x');
    expect(cleanUrl('ftp://a.com')).toBeNull();
    expect(cleanUrl('/relative')).toBeNull();
  });
});

describe('isLastmod', () => {
  it('accepts W3C dates and rejects impossible ones', () => {
    expect(isLastmod('2026-02-28')).toBe(true);
    expect(isLastmod('2026-02-30')).toBe(false);
    expect(isLastmod('2026-12-01T10:30:00+05:30')).toBe(true);
    expect(isLastmod('2026-12-01T10:30')).toBe(false);
    expect(isLastmod('12/01/2026')).toBe(false);
  });
});

describe('buildSitemaps', () => {
  it('writes a urlset with escaped urls and the chosen fields', () => {
    const [x] = buildSitemaps([{ loc: 'https://a.com/?a=1&b=2', lastmod: '2026-01-02' }], { lastmod: 'each', changefreq: 'weekly', priority: '0.8' });
    expect(x).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://a.com/?a=1&amp;b=2</loc>\n    <lastmod>2026-01-02</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n</urlset>\n',
    );
  });
  it('uses one fixed date for all, or none', () => {
    const e = [{ loc: 'https://a.com/', lastmod: '2026-01-02' }];
    expect(buildSitemaps(e, { ...none, lastmod: '2026-05-05' })[0]).toContain('<lastmod>2026-05-05</lastmod>');
    expect(buildSitemaps(e, none)[0]).not.toContain('lastmod');
  });
  it('splits at 50,000 urls and returns nothing for an empty list', () => {
    const many = Array.from({ length: MAX_URLS + 1 }, (_, i) => ({ loc: `https://a.com/${i}`, lastmod: '' }));
    const files = buildSitemaps(many, none);
    expect(files).toHaveLength(2);
    expect(files[1].match(/<url>/g)).toHaveLength(1);
    expect(buildSitemaps([], none)).toEqual([]);
  });
  it('builds an index', () => {
    expect(buildSitemapIndex(['https://a.com/s1.xml'], '2026-01-02')).toContain('<sitemap>\n    <loc>https://a.com/s1.xml</loc>\n    <lastmod>2026-01-02</lastmod>');
  });
  it('escapes all five XML characters', () => expect(escapeXml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;'));
});

describe('checkSitemap', () => {
  it('passes what it builds, with no errors or warnings', () => {
    const { entries } = parseUrlList(EXAMPLE_URLS);
    const c = checkSitemap(buildSitemaps(entries, DEFAULT_OPTIONS)[0]);
    expect(c.urls).toBe(4);
    expect(c.kind).toBe('urlset');
    expect(c.problems.filter((p) => p.level !== 'note')).toEqual([]);
  });
  it('flags a wrong root, an empty file and missing entries', () => {
    expect(checkSitemap('').problems[0].level).toBe('error');
    expect(checkSitemap('<html></html>').kind).toBe('unknown');
    expect(checkSitemap('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>').problems.some((p) => /No <url>/.test(p.message))).toBe(true);
  });
  it('flags field problems', () => {
    const x =
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>/rel</loc></url><url><loc>https://a.com/?a=1&b=2</loc><lastmod>soon</lastmod><changefreq>often</changefreq><priority>2</priority></url><url><loc>https://b.com/x</loc></url><url><loc>https://b.com/x</loc></url></urlset>';
    const m = checkSitemap(x).problems.map((p) => p.message).join('\n');
    expect(m).toMatch(/Entry 1: <loc> is not an absolute/);
    expect(m).toMatch(/Entry 2: an & in the URL/);
    expect(m).toMatch(/Entry 2: <lastmod> "soon"/);
    expect(m).toMatch(/Entry 2: <changefreq> "often"/);
    expect(m).toMatch(/Entry 2: <priority> "2"/);
    expect(m).toMatch(/Entry 4: https:\/\/b\.com\/x is listed more than once/);
    expect(m).toMatch(/2 hosts/);
  });
  it('checks an index and the 50,000 limit', () => {
    const idx = checkSitemap('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://a.com/s.xml</loc></sitemap></sitemapindex>');
    expect(idx.kind).toBe('sitemapindex');
    expect(idx.urls).toBe(1);
    const big = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + '<url><loc>https://a.com/x</loc></url>'.repeat(MAX_URLS + 1) + '</urlset>';
    expect(checkSitemap(big).problems.some((p) => p.level === 'error' && /limit is 50,000/.test(p.message))).toBe(true);
  });
});
