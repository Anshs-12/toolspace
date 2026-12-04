import { describe, expect, it } from 'vitest';
import { buildDmarc, buildSpf, checkDmarc, checkSpf, dnsLine, DMARC_EMPTY, DMARC_EXAMPLE, readDmarc, readSpf, SPF_EMPTY, SPF_EXAMPLE } from './mailAuth';

const has = (fs: { message: string }[], re: RegExp) => fs.some((f) => re.test(f.message));

describe('spf', () => {
  it('builds in a fixed order', () => {
    expect(buildSpf(SPF_EXAMPLE)).toBe('v=spf1 mx ip4:203.0.113.10 ip6:2001:db8::/32 include:_spf.google.com include:spf.mailprovider.example ~all');
    expect(buildSpf(SPF_EMPTY)).toBe('v=spf1 ~all');
  });
  it('reads a record back and keeps unknown terms', () => {
    const r = readSpf('v=spf1 mx include:a.com ip4:1.2.3.4 exists:x.com -all')!;
    expect(r.form).toMatchObject({ mx: true, includes: 'a.com', ips: '1.2.3.4', all: '-all' });
    expect(r.rest).toEqual(['exists:x.com']);
    expect(buildSpf(r.form)).toBe('v=spf1 mx ip4:1.2.3.4 include:a.com exists:x.com -all');
    expect(readSpf('hello')).toBeNull();
  });
  it('counts DNS lookups and flags over 10', () => {
    const inc = Array.from({ length: 11 }, (_, i) => `include:s${i}.com`).join(' ');
    expect(has(checkSpf(`v=spf1 ${inc} ~all`), /11 terms/)).toBe(true);
    expect(has(checkSpf('v=spf1 include:a.com mx ip4:1.2.3.4 ~all'), /2 of the 10/)).toBe(true);
  });
  it('flags ptr, +all, terms after all, redirect with all, missing all', () => {
    expect(has(checkSpf('v=spf1 ptr -all'), /do not use/)).toBe(true);
    expect(has(checkSpf('v=spf1 +all'), /any server/)).toBe(true);
    expect(has(checkSpf('v=spf1 all'), /any server/)).toBe(true);
    expect(has(checkSpf('v=spf1 -all ip4:1.2.3.4'), /after "all"/)).toBe(true);
    expect(has(checkSpf('v=spf1 redirect=a.com ~all'), /redirect is ignored/)).toBe(true);
    expect(has(checkSpf('v=spf1 mx'), /No all mechanism/)).toBe(true);
  });
  it('validates ip ranges and the prefix', () => {
    expect(has(checkSpf('v=spf1 ip4:300.1.1.1 ~all'), /not a valid ip4/)).toBe(true);
    expect(has(checkSpf('v=spf1 ip4:1.2.3.4/40 ~all'), /not a valid ip4/)).toBe(true);
    expect(has(checkSpf('v=spf1 ip6:1.2.3.4 ~all'), /not a valid ip6/)).toBe(true);
    expect(checkSpf('v=spf1 ip4:1.2.3.4/24 ip6:2001:db8::/32 ~all').filter((f) => f.level !== 'note')).toEqual([]);
  });
  it('requires v=spf1 and flags unknown terms', () => {
    expect(has(checkSpf('spf1 mx'), /start with v=spf1/)).toBe(true);
    expect(has(checkSpf('v=spf1 foo:bar ~all'), /not an SPF mechanism/)).toBe(true);
  });
  it('notes long records', () => {
    expect(has(checkSpf('v=spf1 ' + 'ip4:1.2.3.4 '.repeat(25) + '~all'), /255/)).toBe(true);
  });
});

describe('dmarc', () => {
  it('builds with defaults left out', () => {
    expect(buildDmarc(DMARC_EMPTY)).toBe('v=DMARC1; p=none');
    expect(buildDmarc(DMARC_EXAMPLE)).toBe('v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@example.com');
    expect(buildDmarc({ ...DMARC_EMPTY, p: 'reject', rua: 'a@x.com\nb@x.com', adkim: 's', fo: '1', ruf: 'f@x.com' })).toBe('v=DMARC1; p=reject; rua=mailto:a@x.com,mailto:b@x.com; ruf=mailto:f@x.com; adkim=s; fo=1');
  });
  it('reads a record back', () => {
    expect(readDmarc('v=DMARC1; p=reject; sp=none; rua=mailto:a@x.com,mailto:b@x.com; aspf=s')).toMatchObject({ p: 'reject', sp: 'none', rua: 'a@x.com\nb@x.com', aspf: 's' });
    expect(readDmarc('p=none')).toBeNull();
  });
  it('requires v first and p', () => {
    expect(has(checkDmarc('p=none; v=DMARC1'), /must start with v=DMARC1/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; rua=mailto:a@x.com'), /p is required/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; p=block'), /not a valid policy/)).toBe(true);
  });
  it('warns on historic tags without dropping them from the text', () => {
    for (const k of ['pct=25', 'ri=86400', 'rf=afrf']) {
      const out = checkDmarc(`v=DMARC1; p=quarantine; ${k}; rua=mailto:a@x.com`);
      expect(out.some((x) => x.level === 'warn' && /historic/.test(x.message))).toBe(true);
      expect(has(out, /not one this tool knows/)).toBe(false);
    }
    expect(has(checkDmarc('v=DMARC1; p=none; rua=mailto:a@x.com'), /historic/)).toBe(false);
    expect(buildDmarc({ ...DMARC_EMPTY, p: 'quarantine' })).not.toMatch(/pct|ri=/);
  });
  it('checks alignment, reporting', () => {
    expect(has(checkDmarc('v=DMARC1; p=none; adkim=x'), /adkim must be/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; p=none; rua=https://x.com/r'), /mailto/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; p=none; fo=1'), /fo is ignored/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; p=none'), /No rua/)).toBe(true);
    expect(has(checkDmarc('v=DMARC1; p=none; foo=1'), /not one this tool knows/)).toBe(true);
  });
  it('a clean reject record has only notes', () => {
    expect(checkDmarc('v=DMARC1; p=reject; rua=mailto:a@x.com').filter((f) => f.level !== 'note')).toEqual([]);
  });
});

describe('dns line', () => {
  it('names the host', () => {
    expect(dnsLine('spf', 'mysite.com', 'v=spf1 ~all')).toBe('mysite.com.  TXT  "v=spf1 ~all"');
    expect(dnsLine('dmarc', '', 'v=DMARC1; p=none')).toBe('_dmarc.example.com.  TXT  "v=DMARC1; p=none"');
    expect(dnsLine('spf', 'x.com', '')).toBe('');
  });
});
