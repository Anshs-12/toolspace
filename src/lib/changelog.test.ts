import { describe, expect, it } from 'vitest';
import { CHANGES, changelogFeed } from './changelog';

describe('changelog', () => {
  it('lists days newest first with a label and at least one line each', () => {
    const dates = CHANGES.map((c) => c.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const c of CHANGES) {
      expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.label).toBeTruthy();
      expect(c.items.length).toBeGreaterThan(0);
    }
  });

  it('writes one RSS item per day, newest first, with absolute links and RFC 822 dates', () => {
    const xml = changelogFeed();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<link>https://toolspace.tech/changelog/</link>');
    expect(xml).toContain('<atom:link href="https://toolspace.tech/changelog/feed.xml" rel="self" type="application/rss+xml" />');
    const items = xml.split('<item>').slice(1);
    expect(items.length).toBe(CHANGES.length);
    const links = items.map((i) => i.match(/<link>([^<]+)<\/link>/)![1]);
    expect(links[0]).toBe(`https://toolspace.tech/changelog/#${CHANGES[0]!.date}`);
    expect(links).toEqual([...links].sort((a, b) => (a < b ? 1 : -1)));
    for (const i of items) expect(i).toMatch(/<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} 00:00:00 GMT<\/pubDate>/);
  });

  it('escapes markup in the description so the XML stays well formed', () => {
    const xml = changelogFeed([{ date: '2026-01-02', label: 'A & B', items: ['use <b> & "quotes"'] }]);
    expect(xml).toContain('<title>A &amp; B</title>');
    expect(xml).toContain('&lt;b&gt; &amp; &quot;quotes&quot;');
    expect(xml).not.toContain('<b>');
  });
});
