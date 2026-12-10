import { describe, expect, it } from 'vitest';
import { InvalidParams, TOOLS, toolByName } from './tools';
import { LIMITS } from './limits';

const run = (name: string, args: Record<string, unknown>) => {
  const tool = toolByName(name);
  if (!tool) throw new Error(`no tool ${name}`);
  return tool.run(args);
};

const text = (name: string, args: Record<string, unknown>) => run(name, args).text;

describe('the tool list', () => {
  it('publishes every tool with a name, description and object schema', () => {
    expect(TOOLS.length).toBeGreaterThan(0);
    for (const tool of TOOLS) {
      expect(tool.name).toMatch(/^[a-z0-9_]+$/);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.inputSchema).toMatchObject({ type: 'object', additionalProperties: false });
    }
  });

  it('has no duplicate names', () => {
    expect(new Set(TOOLS.map((t) => t.name)).size).toBe(TOOLS.length);
  });
});

describe('json_validate', () => {
  it('accepts valid JSON', () => {
    expect(text('json_validate', { text: '{"a":[1,2]}' })).toBe('Valid JSON.');
  });

  it('reports the position of the error', () => {
    const result = run('json_validate', { text: '{\n  "a": 1,\n}' });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Invalid JSON: /);
    expect(result.text).toMatch(/line \d+/);
  });

  it('treats empty text as a failure, not as valid JSON', () => {
    expect(run('json_validate', { text: '   ' }).isError).toBe(true);
  });
});

describe('json_format', () => {
  it('formats with two spaces by default', () => {
    expect(text('json_format', { text: '{"b":1,"a":2}' })).toBe('{\n  "a": 2,\n  "b": 1\n}\n');
  });

  it('honours indent and sortKeys', () => {
    expect(text('json_format', { text: '{"b":1,"a":2}', indent: 'minify', sortKeys: false })).toBe('{"b":1,"a":2}\n');
    expect(text('json_format', { text: '{"a":1}', indent: 'tab' })).toBe('{\n\t"a": 1\n}\n');
  });

  it('reports invalid JSON instead of throwing', () => {
    expect(run('json_format', { text: '{' }).isError).toBe(true);
  });

  it('rejects an unknown indent', () => {
    expect(() => run('json_format', { text: '{}', indent: 3 })).toThrow(InvalidParams);
  });
});

describe('json_convert', () => {
  it('turns JSON into CSV and back', () => {
    const csv = text('json_convert', { text: '[{"a":1,"b":"x"},{"a":2,"b":"y"}]', from: 'json', to: 'csv' });
    expect(csv).toBe('a,b\n1,x\n2,y\n');
    const back = text('json_convert', { text: csv, from: 'csv', to: 'json' });
    expect(JSON.parse(back)).toEqual([
      { a: 1, b: 'x' },
      { a: 2, b: 'y' },
    ]);
  });

  it('turns JSON into YAML and back', () => {
    const yaml = text('json_convert', { text: '{"name":"toolspace","free":true}', from: 'json', to: 'yaml' });
    expect(yaml).toContain('name: toolspace');
    const back = text('json_convert', { text: yaml, from: 'yaml', to: 'json' });
    expect(JSON.parse(back)).toEqual({ name: 'toolspace', free: true });
  });

  it('reports unreadable input as a tool error', () => {
    const result = run('json_convert', { text: '{nope}', from: 'json', to: 'csv' });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Could not read the json: /);
  });

  it('refuses converting a format to itself', () => {
    expect(() => run('json_convert', { text: '{}', from: 'json', to: 'json' })).toThrow(InvalidParams);
  });

  it('refuses an unknown format', () => {
    expect(() => run('json_convert', { text: '{}', from: 'xml', to: 'json' })).toThrow(InvalidParams);
  });
});

describe('base64', () => {
  it('round-trips text, standard and URL-safe', () => {
    const encoded = text('base64_encode', { text: 'héllo?' });
    expect(encoded).toBe('aMOpbGxvPw==');
    expect(text('base64_decode', { text: encoded })).toBe('héllo?');
    const urlSafe = text('base64_encode', { text: 'a?b>c', urlSafe: true });
    expect(urlSafe).not.toMatch(/[+/=]/);
    expect(text('base64_decode', { text: urlSafe })).toBe('a?b>c');
  });

  it('reports invalid Base64', () => {
    const result = run('base64_decode', { text: 'not base64!!' });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Invalid Base64: /);
  });

  it('describes binary data instead of dumping it', () => {
    const png = text('base64_encode', { text: '' }); // empty stays empty
    expect(png).toBe('');
    const binary = text('base64_decode', { text: 'iVBORw0KGgo=' });
    expect(binary).toContain('not valid UTF-8 text');
    expect(binary).toContain('bytes');
  });
});

describe('url encoding', () => {
  it('round-trips a query component', () => {
    const encoded = text('url_encode', { text: 'a b&c=d' });
    expect(encoded).toBe('a%20b%26c%3Dd');
    expect(text('url_decode', { text: encoded })).toBe('a b&c=d');
  });

  it('treats + as a space in form mode only', () => {
    expect(text('url_decode', { text: 'a+b', mode: 'form' })).toBe('a b');
    expect(text('url_decode', { text: 'a+b', mode: 'component' })).toBe('a+b');
  });

  it('reports broken percent-encoding', () => {
    const result = run('url_decode', { text: '%E0%A4%A' });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Invalid percent-encoding: /);
  });
});

describe('text_cleanup', () => {
  it('trims, drops empties and removes duplicates by default', () => {
    const result = text('text_cleanup', { text: '  a \n\nb\na\n' });
    expect(result.split('\n\n')[0]).toBe('a\nb');
    expect(result).toContain('4 lines in, 2 out; 1 duplicates and 1 empty lines removed.');
  });

  it('sorts and reverses on request', () => {
    expect(text('text_cleanup', { text: 'b\na', sort: 'az', dedupe: false }).split('\n\n')[0]).toBe('a\nb');
    expect(text('text_cleanup', { text: 'a\nb', reverse: true, dedupe: false }).split('\n\n')[0]).toBe('b\na');
  });

  it('rejects an unknown sort order', () => {
    expect(() => run('text_cleanup', { text: 'a', sort: 'random' })).toThrow(InvalidParams);
  });
});

describe('timestamp_convert', () => {
  it('turns epoch seconds into the other forms', () => {
    const out = text('timestamp_convert', { value: 1765368000 });
    expect(out).toContain('Unix seconds: 1765368000');
    expect(out).toMatch(/ISO 8601 \(UTC\): \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/);
    expect(out).toMatch(/RFC 2822: /);
    expect(out).toMatch(/Relative: /);
  });

  it('agrees with Date.parse for an ISO date', () => {
    const iso = '2026-12-10T09:00:00Z';
    const out = text('timestamp_convert', { value: iso });
    expect(out).toContain(`Unix seconds: ${Date.parse(iso) / 1000}`);
    expect(out).toContain(`Unix milliseconds: ${Date.parse(iso)}`);
  });

  it('adds a local line for a known time zone', () => {
    const out = text('timestamp_convert', { value: 0, timeZone: 'Asia/Kolkata' });
    expect(out).toContain('Local (Asia/Kolkata): 1970-01-01T05:30:00Z'.replace('Z', '+05:30'));
  });

  it('rejects an unknown time zone', () => {
    expect(() => run('timestamp_convert', { value: 0, timeZone: 'Mars/Olympus' })).toThrow(InvalidParams);
  });

  it('reports text it cannot read', () => {
    expect(run('timestamp_convert', { value: 'yesterday-ish' }).isError).toBe(true);
  });
});

describe('input bounds', () => {
  it('refuses text over the character limit', () => {
    const big = 'a'.repeat(LIMITS.textChars + 1);
    expect(() => run('json_validate', { text: big })).toThrow(InvalidParams);
  });

  it('refuses a missing or non-string text', () => {
    expect(() => run('json_validate', {})).toThrow(InvalidParams);
    expect(() => run('json_validate', { text: 5 })).toThrow(InvalidParams);
  });

  it('refuses a boolean argument that is not a boolean', () => {
    expect(() => run('base64_encode', { text: 'a', urlSafe: 'yes' })).toThrow(InvalidParams);
  });

  it('refuses a result larger than the output limit', () => {
    const rows = Array.from({ length: LIMITS.csvRows + 1 }, (_, i) => `{"n":${i}}`).join(',');
    const result = run('json_convert', { text: `[${rows}]`, from: 'json', to: 'csv' });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/over the 5000 row limit/);
  });
});

describe('schema portability', () => {
  // A client that maps tool schemas onto a single-type dialect (Gemini function
  // declarations are the named case) can reject an array-typed "type", so no
  // schema the endpoint publishes may contain one.
  const walk = (node: unknown, path: string, found: string[]): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, `${path}[${i}]`, found));
      return;
    }
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (key === 'type' && Array.isArray(value)) found.push(`${path}.type`);
      walk(value, `${path}.${key}`, found);
    }
  };

  it('never declares "type" as an array, in any tool', () => {
    const found: string[] = [];
    for (const tool of TOOLS) walk(tool.inputSchema, tool.name, found);
    expect(found).toEqual([]);
  });

  it('still accepts the same indent values on json_format', () => {
    expect(text('json_format', { text: '{"a":1}', indent: 2 })).toMatch(/\n {2}"a"/);
    expect(text('json_format', { text: '{"a":1}', indent: 4 })).toMatch(/\n {4}"a"/);
    expect(text('json_format', { text: '{"a":1}', indent: 'tab' })).toMatch(/\n\t"a"/);
    expect(text('json_format', { text: '{"a":1}', indent: 'minify' })).toBe('{"a":1}\n');
    expect(() => run('json_format', { text: '{"a":1}', indent: 3 })).toThrow(InvalidParams);
    expect(() => run('json_format', { text: '{"a":1}', indent: 'spaces' })).toThrow(InvalidParams);
  });

  it('still accepts a string or a number timestamp', () => {
    expect(text('timestamp_convert', { value: '2026-12-10T09:00:00Z' })).toMatch(/ISO 8601 \(UTC\)/);
    expect(text('timestamp_convert', { value: 1765357200 })).toMatch(/ISO 8601 \(UTC\)/);
    expect(() => run('timestamp_convert', { value: true })).toThrow(InvalidParams);
  });
});
