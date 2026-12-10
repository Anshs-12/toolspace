import { describe, expect, it } from 'vitest';
import { USAGE_TABLE, dayBefore, recordUsage, utcDay, type UsageDb } from './usage';
import { STATS_PATH, collectStats, handleStats, renderStatsPage } from './stats';
import { handleMcp } from './server';

/** A D1 stand-in that records what was run and answers from a script. */
function fakeDb(answer: (sql: string, values: unknown[]) => unknown = () => ({ results: [] })) {
  const log: { sql: string; values: unknown[] }[] = [];
  const db: UsageDb = {
    prepare(sql: string) {
      let values: unknown[] = [];
      const statement = {
        bind(...bound: unknown[]) {
          values = bound;
          return statement;
        },
        async run() {
          log.push({ sql, values });
          return answer(sql, values);
        },
        async all<T>() {
          log.push({ sql, values });
          return answer(sql, values) as { results?: T[] };
        },
      };
      return statement;
    },
  };
  return { db, log };
}

const NOW = Date.parse('2026-12-10T09:30:00Z');

describe('utcDay and dayBefore', () => {
  it('gives the UTC date, not the local one', () => {
    expect(utcDay(Date.parse('2026-12-10T23:59:59Z'))).toBe('2026-12-10');
    expect(utcDay(Date.parse('2026-12-10T00:00:00Z'))).toBe('2026-12-10');
    expect(utcDay(Date.parse('2026-12-11T00:00:00Z'))).toBe('2026-12-11');
  });

  it('counts back across month and year ends', () => {
    expect(dayBefore('2026-12-10', 9)).toBe('2026-12-01');
    expect(dayBefore('2027-01-01', 1)).toBe('2026-12-31');
    expect(dayBefore('2026-03-01', 1)).toBe('2026-02-28');
    expect(dayBefore('2026-12-10', 0)).toBe('2026-12-10');
  });
});

describe('recordUsage', () => {
  it('upserts one row for the day and tool, incrementing the counts', async () => {
    const { db, log } = fakeDb();
    await recordUsage(db, 'word_count', true, 12.6, NOW);
    expect(log).toHaveLength(1);
    expect(log[0]!.sql).toContain('INSERT INTO mcp_daily');
    expect(log[0]!.sql).toContain('ON CONFLICT(day, tool) DO UPDATE SET ok = ok + excluded.ok');
    expect(log[0]!.values).toEqual(['2026-12-10', 'word_count', 1, 0, 13]);
  });

  it('records a failure as a fail, not an ok', async () => {
    const { db, log } = fakeDb();
    await recordUsage(db, 'base64_decode', false, 3, NOW);
    expect(log[0]!.values).toEqual(['2026-12-10', 'base64_decode', 0, 1, 3]);
  });

  it('creates the table once and retries when the first write finds no table', async () => {
    let calls = 0;
    const { db, log } = fakeDb((sql) => {
      if (sql.startsWith('INSERT')) {
        calls++;
        if (calls === 1) throw new Error('no such table: mcp_daily');
      }
      return { results: [] };
    });
    await recordUsage(db, 'word_count', true, 5, NOW);
    expect(log).toHaveLength(3);
    expect(log[0]!.sql).toContain('INSERT INTO mcp_daily');
    expect(log[1]!.sql).toBe(USAGE_TABLE);
    expect(log[2]!.sql).toContain('INSERT INTO mcp_daily');
  });

  it('swallows every failure, so counting can never break a call', async () => {
    const { db } = fakeDb(() => {
      throw new Error('D1 is down');
    });
    await expect(recordUsage(db, 'word_count', true, 5, NOW)).resolves.toBeUndefined();
  });

  it('does nothing when no database is bound', async () => {
    await expect(recordUsage(undefined, 'word_count', true, 5, NOW)).resolves.toBeUndefined();
  });

  it('never writes anything but the day, the tool, the counts and the time', async () => {
    const { db, log } = fakeDb();
    await recordUsage(db, 'word_count', true, 5, NOW);
    expect(log[0]!.values).toHaveLength(5);
    expect(log[0]!.sql).not.toMatch(/text|input|output|ip|address|agent/i);
  });
});

describe('collectStats', () => {
  const rows: Record<string, { results: Record<string, unknown>[] }> = {
    totals: { results: [{ ok: 90, fail: 10, ms: 2000 }] },
    tools: {
      results: [
        { tool: 'word_count', ok: 60, fail: 4, ms: 1200 },
        { tool: 'json_format', ok: 30, fail: 6, ms: 800 },
      ],
    },
    days: { results: [{ day: '2026-12-10', ok: 5, fail: 1 }, { day: '2026-12-08', ok: 2, fail: 0 }] },
  };
  const db = fakeDb((sql) => (sql.includes('GROUP BY tool') ? rows.tools : sql.includes('GROUP BY day') ? rows.days : rows.totals)).db;

  it('reads totals, per-tool rows and a gap-filled daily series', async () => {
    const stats = await collectStats(db, NOW);
    expect(stats).not.toBeNull();
    expect(stats!.today).toEqual({ calls: 100, ok: 90, fail: 10, avgMs: 20 });
    expect(stats!.tools.map((t) => t.tool)).toEqual(['word_count', 'json_format']);
    expect(stats!.tools[0]!.avgMs).toBeCloseTo(1200 / 64, 5);
    expect(stats!.days).toHaveLength(30);
    expect(stats!.days[29]).toEqual({ day: '2026-12-10', calls: 6 });
    expect(stats!.days.find((d) => d.day === '2026-12-08')!.calls).toBe(2);
    expect(stats!.days[0]!.day).toBe('2026-11-11');
    expect(stats!.since).toBe('2026-11-11');
  });

  it('returns null when no database is bound', async () => {
    expect(await collectStats(undefined, NOW)).toBeNull();
  });

  it('handles a completely empty table', async () => {
    const empty = fakeDb().db;
    const stats = await collectStats(empty, NOW);
    expect(stats!.month).toEqual({ calls: 0, ok: 0, fail: 0, avgMs: null });
    expect(stats!.tools).toEqual([]);
    expect(stats!.days.every((d) => d.calls === 0)).toBe(true);
  });
});

describe('the page', () => {
  it('says what is counted and what is not', () => {
    const html = renderStatsPage(null);
    expect(html).toContain('Counts only');
    expect(html).toContain('No input, no output, no IP address, no identifier, and no per-request record');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  it('says plainly when there is no database yet', () => {
    expect(renderStatsPage(null)).toContain('Storage is not connected yet');
  });

  it('leaves the website block waiting on the Umami share link, with no numbers', () => {
    const html = renderStatsPage(null);
    expect(html).toContain('Waiting on the Umami share link');
    expect(html).toContain('none are guessed');
  });

  it('renders totals, the tool table and the daily series', async () => {
    const db = fakeDb((sql) =>
      sql.includes('GROUP BY tool')
        ? { results: [{ tool: 'word_count', ok: 60, fail: 4, ms: 1200 }] }
        : sql.includes('GROUP BY day')
          ? { results: [{ day: '2026-12-10', ok: 5, fail: 1 }] }
          : { results: [{ ok: 90, fail: 10, ms: 2000 }] },
    ).db;
    const html = renderStatsPage(await collectStats(db, NOW));
    expect(html).toContain('<code>word_count</code>');
    expect(html).toContain('Today (UTC)');
    expect(html).toContain('Last 30 days');
    expect(html).toContain('<svg');
    expect(html).toContain('peak 6 a day');
  });

  it('shows an error instead of a blank page when the read fails', () => {
    const html = renderStatsPage(null, 'D1 is down');
    expect(html).toContain('could not be read just now: D1 is down');
  });
});

describe('the /stats route', () => {
  it('is not part of the site pages, so it is never prerendered, linked or in the sitemap', async () => {
    const { PAGES } = await import('../site');
    expect(PAGES.some((p) => p.path === STATS_PATH)).toBe(false);
    expect(STATS_PATH).toBe('/stats');
  });

  it('answers GET with HTML, noindex and no caching', async () => {
    const res = await handleStats(new Request('https://toolspace.tech/stats'), undefined);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(await res.text()).toContain('Usage counts');
  });

  it('refuses anything but GET and HEAD', async () => {
    const res = await handleStats(new Request('https://toolspace.tech/stats', { method: 'POST' }), undefined);
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET, HEAD');
  });

  it('still answers when the database throws', async () => {
    const db = fakeDb(() => {
      throw new Error('D1 is down');
    }).db;
    const res = await handleStats(new Request('https://toolspace.tech/stats'), db);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('could not be read just now');
  });
});

describe('a tool call and the D1 row', () => {
  const call = async (env: Record<string, unknown>, body: unknown) => {
    const waited: Promise<unknown>[] = [];
    const res = await handleMcp(
      new Request('https://toolspace.tech/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      env as never,
      { waitUntil: (p: Promise<unknown>) => void waited.push(p) },
    );
    return { res, waited };
  };

  it('answers first and hands the row to waitUntil, after the response', async () => {
    const { db, log } = fakeDb();
    const { res, waited } = await call(
      { USAGE_DB: db },
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'base64_decode', arguments: { text: 'aGVsbG8=' } } },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.content[0].text).toBe('hello');
    expect(waited).toHaveLength(1);
    await Promise.all(waited);
    expect(log).toHaveLength(1);
    expect(log[0]!.values.slice(0, 4)).toEqual([expect.any(String), 'base64_decode', 1, 0]);
  });

  it('records a fail for a call the tool reports as an error', async () => {
    const { db, log } = fakeDb();
    const { waited } = await call({ USAGE_DB: db }, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'json_validate', arguments: { text: '{bad' } } });
    await Promise.all(waited);
    expect(log[0]!.values.slice(1, 4)).toEqual(['json_validate', 0, 1]);
  });

  it('does not count a handoff tool as work done here', async () => {
    const { db, log } = fakeDb();
    const { waited } = await call({ USAGE_DB: db }, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'password_generate', arguments: { secret: 'x' } } });
    await Promise.all(waited);
    expect(log[0]!.values.slice(1, 4)).toEqual(['password_generate', 1, 0]);
  });

  it('gives the same answer when the database is broken or absent', async () => {
    const body = { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'base64_decode', arguments: { text: 'aGVsbG8=' } } };
    const broken = fakeDb(() => {
      throw new Error('D1 is down');
    }).db;
    const a = await call({ USAGE_DB: broken }, body);
    const b = await call({}, body);
    expect((await a.res.json()).result.content[0].text).toBe('hello');
    expect((await b.res.json()).result.content[0].text).toBe('hello');
    await Promise.all([...a.waited, ...b.waited]);
  });
});
