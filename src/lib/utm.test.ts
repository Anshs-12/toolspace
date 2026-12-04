import { describe, expect, it } from 'vitest';
import { checkParams, cleanValue, DEFAULT_OPTIONS, EMPTY, EXAMPLE, readUrl, tagAll, tagUrl, type Params } from './utm';

const p = (o: Partial<Params>): Params => ({ ...EMPTY, ...o });

describe('cleanValue', () => {
  it('lowercases and swaps spaces by option', () => {
    expect(cleanValue('  Spring  Sale ', DEFAULT_OPTIONS)).toBe('spring-sale');
    expect(cleanValue('Spring Sale', { lowercase: false, spaces: 'underscore' })).toBe('Spring_Sale');
    expect(cleanValue('Spring Sale', { lowercase: false, spaces: 'encode' })).toBe('Spring Sale');
  });
});

describe('tagUrl', () => {
  it('adds parameters in a fixed order and keeps the path and fragment', () => {
    expect(tagUrl('https://example.com/pricing#plans', EXAMPLE, DEFAULT_OPTIONS).url).toBe('https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale&utm_content=top_link#plans');
  });
  it('keeps other query parameters and replaces existing utm ones', () => {
    const r = tagUrl('https://example.com/?ref=a&utm_source=old&x=1', p({ utm_source: 'new' }), DEFAULT_OPTIONS);
    expect(r.url).toBe('https://example.com/?ref=a&x=1&utm_source=new');
  });
  it('encodes spaces as %20 and special characters', () => {
    expect(tagUrl('https://example.com/', p({ utm_campaign: 'a b&c' }), { lowercase: false, spaces: 'encode' }).url).toBe('https://example.com/?utm_campaign=a%20b%26c');
  });
  it('returns the URL unchanged when nothing is filled, and reports bad input', () => {
    expect(tagUrl('https://example.com/a', EMPTY, DEFAULT_OPTIONS).url).toBe('https://example.com/a');
    expect(tagUrl('example.com', EXAMPLE, DEFAULT_OPTIONS).error).toMatch(/http/);
    expect(tagUrl('http://', EXAMPLE, DEFAULT_OPTIONS).error).toMatch(/not a valid/);
    expect(tagUrl('', EXAMPLE, DEFAULT_OPTIONS)).toEqual({ url: '', error: '' });
  });
});

describe('tagAll and readUrl', () => {
  it('tags each line and skips bad ones', () => {
    const r = tagAll('https://a.com/\nnope\n\nhttps://b.com/x', p({ utm_source: 's' }), DEFAULT_OPTIONS);
    expect(r.lines).toHaveLength(3);
    expect(r.urls).toBe('https://a.com/?utm_source=s\nhttps://b.com/x?utm_source=s');
    expect(r.lines[1].error).not.toBe('');
  });
  it('reads parameters back and returns the rest of the URL', () => {
    const r = readUrl('https://a.com/p?id=2&utm_source=x&utm_medium=email#top')!;
    expect(r.params.utm_source).toBe('x');
    expect(r.params.utm_medium).toBe('email');
    expect(r.base).toBe('https://a.com/p?id=2#top');
    expect(readUrl('nope')).toBeNull();
  });
});

describe('checkParams', () => {
  it('says nothing for an empty form and warns about missing required three', () => {
    expect(checkParams(EMPTY, DEFAULT_OPTIONS)).toEqual([]);
    const m = checkParams(p({ utm_source: 'x' }), DEFAULT_OPTIONS).map((x) => x.message).join('\n');
    expect(m).toMatch(/utm_medium is empty/);
    expect(m).toMatch(/utm_campaign is empty/);
    expect(m).not.toMatch(/utm_source is empty/);
  });
  it('warns about capitals and special characters', () => {
    const m = checkParams(p({ utm_source: 'News Letter', utm_medium: 'e&mail', utm_campaign: 'x' }), DEFAULT_OPTIONS).map((x) => x.message).join('\n');
    expect(m).toMatch(/utm_source has capital letters/);
    expect(m).toMatch(/utm_source has spaces/);
    expect(m).toMatch(/utm_medium contains/);
  });
  it('is clean of warnings for tidy values', () => {
    expect(checkParams(EXAMPLE, DEFAULT_OPTIONS).filter((x) => x.level === 'warn')).toEqual([]);
  });
});
