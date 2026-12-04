import { describe, expect, it } from 'vitest';
import { addSource, checkPolicy, formatOutput, formatPolicy, parsePolicy, PRESETS, removeDirective } from './csp';

const msgs = (p: string) => checkPolicy(parsePolicy(p)).map((f) => f.level + ':' + f.message);
const has = (p: string, re: RegExp) => msgs(p).some((m) => re.test(m));

describe('csp', () => {
  it('parses and formats, dropping a header name', () => {
    const ds = parsePolicy("Content-Security-Policy: default-src 'self' ; img-src  https: data:");
    expect(ds).toEqual([
      { name: 'default-src', values: ["'self'"] },
      { name: 'img-src', values: ['https:', 'data:'] },
    ]);
    expect(formatPolicy(ds)).toBe("default-src 'self'; img-src https: data:");
  });
  it('adds and removes sources', () => {
    let ds = parsePolicy("script-src 'none'");
    ds = addSource(ds, 'script-src', 'https://cdn.example.com');
    expect(formatPolicy(ds)).toBe('script-src https://cdn.example.com');
    ds = addSource(ds, 'script-src', 'https://cdn.example.com');
    expect(formatPolicy(ds)).toBe('script-src https://cdn.example.com');
    ds = addSource(ds, 'img-src', "'self'");
    expect(formatPolicy(removeDirective(ds, 'script-src'))).toBe("img-src 'self'");
  });
  it('flags unquoted keywords', () => {
    expect(has("default-src self", /needs single quotes/)).toBe(true);
  });
  it('flags unsafe-inline, unsafe-eval, wildcard, schemes', () => {
    expect(has("script-src 'unsafe-inline'", /unsafe-inline/)).toBe(true);
    expect(has("script-src 'self' 'unsafe-eval'", /unsafe-eval/)).toBe(true);
    expect(has('script-src *', /any host/)).toBe(true);
    expect(has('script-src https: data:', /whole scheme/)).toBe(true);
  });
  it('notes that a nonce makes unsafe-inline ignored', () => {
    expect(has("script-src 'nonce-abc' 'unsafe-inline'", /ignore 'unsafe-inline'/)).toBe(true);
  });
  it('notes strict-dynamic ignores hosts and warns without nonce', () => {
    expect(has("script-src 'nonce-abc' 'strict-dynamic' https://a.com", /ignore host names/)).toBe(true);
    expect(has("script-src 'strict-dynamic'", /no nonce|there is none/)).toBe(true);
  });
  it('warns on missing script-src and object-src, notes base-uri and frame-ancestors', () => {
    expect(has("img-src 'self'", /No script-src or default-src/)).toBe(true);
    expect(has("img-src 'self'", /No object-src/)).toBe(true);
    expect(has("default-src 'self'", /No base-uri/)).toBe(true);
    expect(has("default-src 'self'", /No frame-ancestors/)).toBe(true);
  });
  it('flags unknown, duplicate, mixed none', () => {
    expect(has("default-src 'self'; scrpt-src 'self'", /not a directive this tool knows/)).toBe(true);
    expect(has("default-src 'self'; default-src https:", /more than once/)).toBe(true);
    expect(has("default-src 'none' 'self'", /mixes 'none'/)).toBe(true);
  });
  it('presets have no errors or warnings', () => {
    for (const p of PRESETS) {
      const bad = checkPolicy(parsePolicy(p.policy)).filter((f) => f.level !== 'note');
      expect(bad, p.id).toEqual([]);
    }
  });
  it('formats outputs', () => {
    const ds = parsePolicy("default-src 'self'");
    expect(formatOutput(ds, 'header')).toBe("Content-Security-Policy: default-src 'self'");
    expect(formatOutput(ds, 'report-only')).toMatch(/^Content-Security-Policy-Report-Only: /);
    expect(formatOutput(ds, 'nginx')).toBe(`add_header Content-Security-Policy "default-src 'self'" always;`);
    expect(formatOutput(ds, 'apache')).toBe(`Header always set Content-Security-Policy "default-src 'self'"`);
    expect(formatOutput(ds, 'headers-file')).toBe("/*\n  Content-Security-Policy: default-src 'self'");
    expect(formatOutput([], 'header')).toBe('');
  });
});
