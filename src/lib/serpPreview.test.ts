import { describe, expect, it } from 'vitest';
import { buildPreview, EXAMPLE, fromHtml, notes, urlTrail, wrapLines, type Measure } from './serpPreview';

const m: Measure = (t, px) => t.length * (px / 2); // 10px per char at 20px, 7px at 14px

describe('wrapLines', () => {
  it('keeps short text on one line', () => expect(wrapLines('hello world', 600, 1, 20, m)).toEqual({ lines: ['hello world'], truncated: false }));
  it('wraps on word boundaries across lines', () => {
    const r = wrapLines('aaaa bbbb cccc dddd', 90, 2, 20, m);
    expect(r.lines).toEqual(['aaaa bbbb', 'cccc dddd']);
    expect(r.truncated).toBe(false);
  });
  it('ends the last line with an ellipsis when text is left over', () => {
    const r = wrapLines('aaaa bbbb cccc dddd eeee', 90, 2, 20, m);
    expect(r.truncated).toBe(true);
    expect(r.lines[1].endsWith('\u2026')).toBe(true);
    expect(r.lines[1].length * 10).toBeLessThanOrEqual(90);
  });
  it('cuts a single word that is too wide', () => {
    const r = wrapLines('x'.repeat(100), 100, 1, 20, m);
    expect(r.truncated).toBe(true);
    expect(r.lines[0].length * 10).toBeLessThanOrEqual(100);
  });
  it('handles empty text', () => expect(wrapLines('  ', 100, 2, 20, m)).toEqual({ lines: [], truncated: false }));
  it('cuts a very long unbroken string with a handful of measurements, not one per character', () => {
    let calls = 0;
    const counting: Measure = (t, px) => (calls++, m(t, px));
    const r = wrapLines('x'.repeat(100_000), 100, 1, 20, counting);
    expect(r.lines).toEqual(['xxxxxxxxx\u2026']);
    expect(calls).toBeLessThan(40);
  });
});

describe('urlTrail', () => {
  it('shows the host and the path as a trail', () => {
    expect(urlTrail('https://acme.example/guides/anvil-sizing')).toEqual({ site: 'https://acme.example', trail: ' \u203a guides \u203a anvil-sizing' });
    expect(urlTrail('acme.example')).toEqual({ site: 'https://acme.example', trail: '' });
    expect(urlTrail('')).toBeNull();
    expect(urlTrail('http://')).toBeNull();
  });
});

describe('buildPreview and notes', () => {
  it('flags a long title and description per device', () => {
    const p = buildPreview(EXAMPLE.title, EXAMPLE.description, 'desktop', m);
    expect(p.titleChars).toBe(EXAMPLE.title.length);
    const msgs = notes(EXAMPLE.title, EXAMPLE.description, 'desktop', p).map((n) => n.message).join('\n');
    expect(msgs).toMatch(/title is about 620px/);
    expect(msgs).toMatch(/description is about/);
    expect(notes('', '', 'desktop', buildPreview('', '', 'desktop', m)).map((n) => n.message).join(' ')).toMatch(/No title/);
  });
  it('is quiet about a short title and description that fit', () => {
    const p = buildPreview('A good title for the page', 'A short description of the page.', 'desktop', m);
    expect(notes('A good title for the page', 'A short description of the page.', 'desktop', p).filter((n) => n.level === 'warn')).toEqual([]);
  });
});

describe('fromHtml', () => {
  it('reads title, description and canonical, decoding entities', () => {
    const h = `<head><title>Fish &amp; Chips | Shop</title><meta name="description" content="It&#39;s the best &quot;fish&quot;"><link rel="canonical" href="https://a.example/fish"></head>`;
    expect(fromHtml(h)).toEqual({ title: 'Fish & Chips | Shop', description: 'It\'s the best "fish"', url: 'https://a.example/fish' });
    expect(fromHtml('<p>hi</p>')).toEqual({ title: '', description: '', url: '' });
  });
});
