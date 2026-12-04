import { describe, expect, it } from 'vitest';
import { buildLlmsTxt, EMPTY_LLMS, EXAMPLE_LLMS, parseLlmsTxt, type LlmsConfig } from './llmsTxt';

const full: LlmsConfig = {
  name: 'Acme',
  summary: 'Acme makes anvils.\nShips worldwide.',
  baseUrl: 'https://acme.example/',
  details: 'Prices are in USD.',
  sections: [
    { title: 'Docs', summary: '', links: [{ title: 'Start', url: 'start.md', note: 'how to begin' }, { title: 'API', url: 'https://acme.example/api.md', note: '' }] },
    { title: 'Optional', summary: 'Extra reading.', links: [{ title: 'Blog', url: 'https://acme.example/blog', note: '' }] },
  ],
};

describe('buildLlmsTxt', () => {
  it('writes the title, summary, base url, details and sections in order', () => {
    expect(buildLlmsTxt(full)).toBe(
      '# Acme\n\n> Acme makes anvils.\n> Ships worldwide.\n\nBase URL: https://acme.example/\n\nPrices are in USD.\n\n## Docs\n\n- [Start](start.md): how to begin\n- [API](https://acme.example/api.md)\n\n## Optional\n\nExtra reading.\n\n- [Blog](https://acme.example/blog)\n',
    );
  });

  it('leaves out empty parts and incomplete links', () => {
    expect(buildLlmsTxt(EMPTY_LLMS)).toBe('');
    const c: LlmsConfig = { ...EMPTY_LLMS, name: 'A', sections: [{ title: 'S', summary: '', links: [{ title: 'x', url: '', note: '' }] }, { title: '', summary: '', links: [{ title: 'y', url: 'https://e.com', note: '' }] }] };
    expect(buildLlmsTxt(c)).toBe('# A\n');
  });
});

describe('parseLlmsTxt', () => {
  it('round-trips a built file with no problems beyond notes', () => {
    const r = parseLlmsTxt(buildLlmsTxt(full));
    expect(r.config).toEqual(full);
    expect(r.linkCount).toBe(3);
    expect(r.problems.filter((p) => p.level !== 'note')).toEqual([]);
  });

  it('requires an H1 first and only one', () => {
    expect(parseLlmsTxt('hello').problems.some((p) => p.level === 'error' && /start with an H1/.test(p.message))).toBe(true);
    expect(parseLlmsTxt('# A\n\n# B\n').problems.some((p) => p.level === 'error' && /Only one H1/.test(p.message))).toBe(true);
    expect(parseLlmsTxt('').problems[0].level).toBe('error');
  });

  it('warns about a missing summary, http links, duplicates and non-link items', () => {
    const r = parseLlmsTxt('# A\n\n## S\n\n- [a](http://e.com/x.md)\n- [b](http://e.com/x.md)\n- plain item\n');
    const msgs = r.problems.map((p) => p.message).join('\n');
    expect(msgs).toMatch(/No summary/);
    expect(msgs).toMatch(/uses http/);
    expect(msgs).toMatch(/already listed on line 5/);
    expect(msgs).toMatch(/not a link entry/);
  });

  it('ignores headings inside code fences and a leading BOM', () => {
    const r = parseLlmsTxt('\uFEFF# A\n\n> s\n\n```\n## not a section\n```\n');
    expect(r.config.sections).toEqual([]);
    expect(r.config.name).toBe('A');
    expect(r.problems.filter((p) => p.level === 'error')).toEqual([]);
  });

  it('notes relative links when there is no base url', () => {
    const r = parseLlmsTxt('# A\n\n> s\n\n## S\n\n- [a](a.md)\n');
    expect(r.problems.some((p) => /relative link resolves/.test(p.message))).toBe(true);
  });
});

it('the worked example matches the real output and checks clean', async () => {
  const { default: content } = await import('../tools/content/llms-txt');
  const out = buildLlmsTxt(EXAMPLE_LLMS);
  expect(out).toBe(content.example!.output);
  expect(parseLlmsTxt(out).problems.filter((p) => p.level !== 'note')).toEqual([]);
});
