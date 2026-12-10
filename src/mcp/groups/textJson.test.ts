import { describe, expect, it } from 'vitest';
import { InvalidParams, toolByName } from '../tools';
import { TEXT_JSON_TOOLS } from './textJson';

const call = (name: string, args: Record<string, unknown>) => {
  const tool = toolByName(name);
  if (!tool) throw new Error(`no tool named ${name}`);
  return tool.run(args);
};
const text = (name: string, args: Record<string, unknown>) => call(name, args).text;

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** One valid call per tool, so every entry in the group is proven to run. */
const SAMPLES: Record<string, Record<string, unknown>> = {
  word_count: { text: 'Hello world. Two sentences here!' },
  case_convert: { text: 'hello world', mode: 'snake' },
  title_case: { text: 'the quick brown fox jumps', style: 'ap' },
  lorem_ipsum: { unit: 'sentences', count: 2 },
  slug_generate: { text: 'Hello, World!' },
  list_to_sql_in: { text: 'a\nb' },
  email_extract: { text: 'Write to a@b.com or c@d.org.' },
  json_to_typescript: { text: '{"a":1,"b":["x"]}' },
  jsonpath_query: { text: '{"a":[{"b":1}]}', expression: '$.a[*].b' },
  yaml_validate: { text: 'a: 1\nb: two\n' },
  json_diff: { before: '{"a":1}', after: '{"a":2,"c":3}' },
  text_diff: { left: 'a\nb', right: 'a\nc' },
  regex_test: { pattern: '\\d+', flags: 'g', text: 'a1 b22' },
  cron_explain: { expression: '0 9 * * 1', count: 3 },
  chmod_calc: { mode: '755' },
  http_status: { query: '404' },
  user_agent_parse: { userAgent: UA },
  markdown_to_html: { text: '# Hi\n\nSome *text*.' },
  subnet_calc: { cidr: '192.168.1.10/24' },
  ab_test: { visitorsA: 1000, conversionsA: 100, visitorsB: 1000, conversionsB: 130 },
  startup_metrics: { metric: 'runway', cash: 100000, monthlyRevenue: 5000, monthlyCosts: 15000 },
  uuid_generate: { count: 2, version: 7 },
  mock_json: { rows: 2, format: 'json' },
};

describe('the text and JSON group', () => {
  it('covers every tool with a sample, and every sample names a real tool', () => {
    const names = TEXT_JSON_TOOLS.map((t) => t.name);
    expect(Object.keys(SAMPLES).sort()).toEqual([...names].sort());
  });

  it('runs each tool on its sample without reporting a failure', () => {
    for (const [name, args] of Object.entries(SAMPLES)) {
      const result = call(name, args);
      expect(result.isError, name).toBeUndefined();
      expect(result.text.length, name).toBeGreaterThan(0);
    }
  });

  it('publishes a JSON schema for every tool', () => {
    for (const tool of TEXT_JSON_TOOLS) {
      expect(tool.inputSchema.type, tool.name).toBe('object');
      expect(tool.description.length, tool.name).toBeGreaterThan(10);
      expect(tool.handoff, tool.name).toBeUndefined();
    }
  });
});

describe('what the tools answer', () => {
  it('counts words and time', () => {
    const out = text('word_count', SAMPLES.word_count!);
    expect(out).toContain('Words: 5');
    expect(out).toContain('Sentences: 2');
    expect(out).toContain('Reading time:');
  });

  it('converts case', () => {
    expect(text('case_convert', { text: 'Hello there world', mode: 'snake' })).toBe('hello_there_world');
    expect(text('case_convert', { text: 'hello world', mode: 'constant' })).toBe('HELLO_WORLD');
  });

  it('applies the chosen title style', () => {
    expect(text('title_case', { text: 'the quick brown fox jumps', style: 'ap' })).toBe('The Quick Brown Fox Jumps');
  });

  it('makes slugs and SQL lists', () => {
    expect(text('slug_generate', { text: 'Hello, World!' })).toBe('hello-world');
    expect(text('list_to_sql_in', { text: "a\nb'c" })).toContain("'a'");
    expect(text('list_to_sql_in', { text: "a\nb'c" })).toContain("'b''c'");
  });

  it('extracts and reports addresses', () => {
    const out = text('email_extract', { text: 'a@b.com a@b.com c@d.org' });
    expect(out).toContain('a@b.com');
    expect(out).toContain('2 address(es)');
    expect(out).toContain('1 duplicate(s)');
  });

  it('writes TypeScript from JSON', () => {
    const out = text('json_to_typescript', { text: '{"a":1,"b":["x"]}' });
    expect(out).toContain('export interface Root');
    expect(out).toContain('a: number');
    expect(out).toContain('b: string[]');
  });

  it('queries JSON with JSONPath, and says when nothing matches', () => {
    expect(text('jsonpath_query', SAMPLES.jsonpath_query!)).toContain("['a'][0]['b'] = 1");
    expect(text('jsonpath_query', { text: '{"a":1}', expression: '$.b' })).toContain('No matches');
  });

  it('validates YAML both ways', () => {
    expect(text('yaml_validate', { text: 'a: 1' })).toContain('Valid YAML');
    const bad = call('yaml_validate', { text: 'a: [1,\n' });
    expect(bad.isError).toBe(true);
    expect(bad.text).toContain('Invalid YAML');
  });

  it('lists JSON changes by path', () => {
    const out = text('json_diff', SAMPLES.json_diff!);
    expect(out).toContain('~ $.a: 1 -> 2');
    expect(out).toContain('+ $.c: 3');
    expect(text('json_diff', { before: '{"a":1}', after: '{"a":1}' })).toContain('identical');
  });

  it('diffs two texts line by line', () => {
    const out = text('text_diff', SAMPLES.text_diff!);
    expect(out).toContain('- b');
    expect(out).toContain('+ c');
    expect(out).toContain('1 added, 1 removed');
    expect(text('text_diff', { left: 'same', right: 'same' })).toContain('identical');
  });

  it('runs a regular expression and replaces with it', () => {
    expect(text('regex_test', SAMPLES.regex_test!)).toContain('2 match(es)');
    const replaced = text('regex_test', { pattern: '(\\w)@', flags: 'g', text: 'a@ b@', replacement: '$1-at-' });
    expect(replaced).toContain('a-at- b-at-');
    expect(call('regex_test', { pattern: '(', text: 'x' }).isError).toBe(true);
  });

  it('explains a cron expression with future runs in UTC', () => {
    const out = text('cron_explain', SAMPLES.cron_explain!);
    expect(out).toContain('0 9 * * 1');
    expect(out).toContain('UTC');
    expect(call('cron_explain', { expression: '99 * * * *' }).isError).toBe(true);
  });

  it('converts a chmod mode both ways', () => {
    const out = text('chmod_calc', { mode: '755' });
    expect(out).toContain('Octal: 755');
    expect(out).toContain('Numeric: 493');
    expect(text('chmod_calc', { mode: 'rwxr-xr-x' })).toContain('Octal: 755');
    expect(call('chmod_calc', { mode: 'nonsense' }).isError).toBe(true);
  });

  it('looks up an HTTP status code', () => {
    expect(text('http_status', { query: '404' })).toContain('404');
    expect(call('http_status', { query: 'zzzz' }).isError).toBe(true);
  });

  it('parses a User-Agent string', () => {
    const parsed = JSON.parse(text('user_agent_parse', SAMPLES.user_agent_parse!));
    expect(JSON.stringify(parsed)).toContain('Chrome');
  });

  it('renders Markdown', () => {
    const out = text('markdown_to_html', SAMPLES.markdown_to_html!);
    expect(out).toContain('<h1');
    expect(out).toContain('<em>text</em>');
  });

  it('calculates a subnet', () => {
    const out = text('subnet_calc', SAMPLES.subnet_calc!);
    expect(out).toContain('Network: 192.168.1.0');
    expect(out).toContain('Broadcast: 192.168.1.255');
    expect(out).toContain('Usable hosts: 254');
    expect(call('subnet_calc', { cidr: '300.1.1.1/24' }).isError).toBe(true);
  });

  it('runs an A/B test and rejects impossible counts', () => {
    const out = text('ab_test', SAMPLES.ab_test!);
    expect(out).toContain('A: 10.00%');
    expect(out).toContain('B: 13.00%');
    expect(out).toContain('p =');
    expect(call('ab_test', { visitorsA: 10, conversionsA: 20, visitorsB: 10, conversionsB: 5 }).isError).toBe(true);
  });

  it('works out startup metrics and reports bad numbers', () => {
    const runway = JSON.parse(text('startup_metrics', SAMPLES.startup_metrics!));
    expect(runway).toBeTypeOf('object');
    expect(call('startup_metrics', { metric: 'churn', startCustomers: 0, lostCustomers: 0 }).isError).toBe(true);
  });

  it('generates UUIDs in the version asked for', () => {
    const lines = text('uuid_generate', { count: 3, version: 4 }).split('\n');
    expect(lines).toHaveLength(3);
    for (const line of lines) expect(line).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(text('uuid_generate', { count: 1, version: 7 })).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(() => call('uuid_generate', { version: 5 })).toThrow(InvalidParams);
  });

  it('generates the same mock rows for the same seed', () => {
    const a = text('mock_json', { rows: 2, seed: 'fixed' });
    const b = text('mock_json', { rows: 2, seed: 'fixed' });
    expect(a).toBe(b);
    expect(JSON.parse(a)).toHaveLength(2);
    expect(text('mock_json', { rows: 2, format: 'csv' }).split('\r\n')[0]).toContain(',');
  });

  it('makes placeholder text', () => {
    expect(text('lorem_ipsum', { unit: 'words', count: 5 }).split(' ').length).toBeGreaterThan(2);
  });
});

describe('bounds', () => {
  it('reports a missing argument as InvalidParams', () => {
    expect(() => call('jsonpath_query', { text: '{}' })).toThrow(InvalidParams);
  });

  it('refuses text over the character limit', () => {
    const huge = 'a'.repeat(200_001);
    expect(() => call('word_count', { text: huge })).toThrow(InvalidParams);
  });

  it('refuses an integer out of range', () => {
    expect(() => call('lorem_ipsum', { count: 1000 })).toThrow(InvalidParams);
    expect(() => call('uuid_generate', { count: 0 })).toThrow(InvalidParams);
  });
});
