/**
 * /stats: the call counts the MCP endpoint keeps, on one page the owner opens by
 * URL. Server-rendered here rather than built as a page, because it is live data
 * and must never be prerendered, indexed, linked or cached.
 *
 * Counts only. Every number on this page comes from the mcp_daily table in D1,
 * which holds one row per day and tool: how many calls, how many worked, how many
 * did not, and the summed duration. No input, no output, no address, no
 * identifier, and nothing per request.
 */
import { dayBefore, utcDay, type UsageDb } from './usage';

export const STATS_PATH = '/stats';

/** The window the tool table and the daily series cover. */
const WINDOW_DAYS = 30;

export interface Totals {
  calls: number;
  ok: number;
  fail: number;
  avgMs: number | null;
}

export interface ToolRow extends Totals {
  tool: string;
}

export interface DayRow {
  day: string;
  calls: number;
}

export interface Stats {
  today: Totals;
  week: Totals;
  month: Totals;
  tools: ToolRow[];
  days: DayRow[];
  since: string;
  generatedAt: string;
}

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

function totals(row: Record<string, unknown> | undefined): Totals {
  const ok = num(row?.ok);
  const fail = num(row?.fail);
  const ms = num(row?.ms);
  const calls = ok + fail;
  return { calls, ok, fail, avgMs: calls ? ms / calls : null };
}

/**
 * Read the counts. Returns null when the database is not bound (the page then
 * says so plainly) and throws only if a query fails, which the handler turns into
 * a readable error page.
 */
export async function collectStats(db: UsageDb | undefined, now: number = Date.now()): Promise<Stats | null> {
  if (!db) return null;
  const today = utcDay(now);
  const weekStart = dayBefore(today, 6);
  const monthStart = dayBefore(today, WINDOW_DAYS - 1);
  const one = async (sql: string, day: string) => {
    const res = await db.prepare(sql).bind(day).all<Record<string, unknown>>();
    return res.results?.[0];
  };
  const totalsSql = 'SELECT COALESCE(SUM(ok), 0) AS ok, COALESCE(SUM(fail), 0) AS fail, COALESCE(SUM(total_ms), 0) AS ms FROM mcp_daily WHERE day >= ?1';
  const toolsRes = await db
    .prepare('SELECT tool, SUM(ok) AS ok, SUM(fail) AS fail, SUM(total_ms) AS ms FROM mcp_daily WHERE day >= ?1 GROUP BY tool ORDER BY SUM(ok) + SUM(fail) DESC, tool ASC')
    .bind(monthStart)
    .all<Record<string, unknown>>();
  const daysRes = await db
    .prepare('SELECT day, SUM(ok) AS ok, SUM(fail) AS fail FROM mcp_daily WHERE day >= ?1 GROUP BY day ORDER BY day ASC')
    .bind(monthStart)
    .all<Record<string, unknown>>();

  const counts = new Map<string, number>();
  for (const row of daysRes.results ?? []) counts.set(String(row.day), num(row.ok) + num(row.fail));
  const days: DayRow[] = [];
  for (let i = WINDOW_DAYS - 1; i >= 0; i--) {
    const day = dayBefore(today, i);
    days.push({ day, calls: counts.get(day) ?? 0 });
  }

  return {
    today: totals(await one(totalsSql, today)),
    week: totals(await one(totalsSql, weekStart)),
    month: totals(await one(totalsSql, monthStart)),
    tools: (toolsRes.results ?? []).map((row) => ({ tool: String(row.tool), ...totals(row) })),
    days,
    since: monthStart,
    generatedAt: new Date(now).toISOString().replace('.000Z', 'Z'),
  };
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pct = (part: number, whole: number): string => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '–');
const ms = (value: number | null): string => (value === null ? '–' : value < 10 ? `${value.toFixed(1)} ms` : `${Math.round(value)} ms`);
const count = (n: number): string => n.toLocaleString('en-US');

/** A small bar per day, so a trend is visible without a chart library. */
function series(days: DayRow[]): string {
  if (!days.some((d) => d.calls > 0)) return '<p class="empty">No calls recorded in the last 30 days.</p>';
  const width = 620;
  const height = 90;
  const gap = 2;
  const bar = (width - gap * (days.length - 1)) / days.length;
  const max = Math.max(1, ...days.map((d) => d.calls));
  const bars = days
    .map((d, i) => {
      const h = Math.round((d.calls / max) * (height - 18));
      const x = (i * (bar + gap)).toFixed(1);
      const y = height - 14 - h;
      return `<rect x="${x}" y="${y}" width="${bar.toFixed(1)}" height="${h}" rx="1"><title>${esc(d.day)}: ${count(d.calls)} call(s)</title></rect>`;
    })
    .join('');
  const first = days[0]!.day;
  const last = days[days.length - 1]!.day;
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Calls per day from ${esc(first)} to ${esc(last)}, peak ${count(max)}">
  <g fill="currentColor">${bars}</g>
  <g class="axis"><text x="0" y="${height - 2}">${esc(first)}</text><text x="${width}" y="${height - 2}" text-anchor="end">${esc(last)}</text><text x="${width / 2}" y="${height - 2}" text-anchor="middle">peak ${count(max)} a day</text></g>
</svg>`;
}

function totalsRow(label: string, t: Totals): string {
  return `<tr><th scope="row">${esc(label)}</th><td>${count(t.calls)}</td><td>${count(t.ok)}</td><td>${count(t.fail)}</td><td>${pct(t.ok, t.calls)}</td><td>${ms(t.avgMs)}</td></tr>`;
}

/** The whole page. `stats` is null when no database is bound yet. */
export function renderStatsPage(stats: Stats | null, error?: string): string {
  const mcp = error
    ? `<p class="empty">The counts could not be read just now: ${esc(error)}</p>`
    : !stats
      ? `<p class="empty">Storage is not connected yet: the page has no database to read. Counts will appear here once the D1 database is bound and the endpoint has taken a few calls.</p>`
      : `
    <table class="totals">
      <caption>MCP endpoint calls</caption>
      <thead><tr><th scope="col">Window</th><th scope="col">Calls</th><th scope="col">Worked</th><th scope="col">Failed</th><th scope="col">Success</th><th scope="col">Average</th></tr></thead>
      <tbody>
        ${totalsRow('Today (UTC)', stats.today)}
        ${totalsRow('Last 7 days', stats.week)}
        ${totalsRow('Last 30 days', stats.month)}
      </tbody>
    </table>

    <h2>Per tool, last 30 days</h2>
    ${
      stats.tools.length
        ? `<table class="tools">
      <thead><tr><th scope="col">Tool</th><th scope="col">Calls</th><th scope="col">Worked</th><th scope="col">Failed</th><th scope="col">Average</th></tr></thead>
      <tbody>
        ${stats.tools
          .map(
            (t) =>
              `<tr><th scope="row"><code>${esc(t.tool)}</code></th><td>${count(t.calls)}</td><td>${count(t.ok)}</td><td>${count(t.fail)}</td><td>${ms(t.avgMs)}</td></tr>`,
          )
          .join('\n        ')}
      </tbody>
    </table>`
        : '<p class="empty">No calls recorded in the last 30 days.</p>'
    }

    <h2>Calls a day, last 30 days</h2>
    ${series(stats.days)}
    <p class="note">Every bar is a UTC day. The table above covers ${esc(stats.since)} to ${esc(stats.generatedAt.slice(0, 10))}.</p>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Usage counts - toolspace</title>
<style>
  :root { color-scheme: light dark; --fg: #1a1a1a; --muted: #5f6673; --line: #e3e6ea; --card: #f6f7f9; --accent: #2563eb; }
  @media (prefers-color-scheme: dark) { :root { --fg: #ececf1; --muted: #9aa2b1; --line: #2a2f38; --card: #16181d; --accent: #7aa2ff; } }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 2.5rem 1.25rem 4rem; font: 15px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--fg); background: var(--card); }
  main { max-width: 52rem; margin: 0 auto; }
  h1 { font-size: 1.5rem; margin: 0 0 .25rem; letter-spacing: -.01em; }
  h2 { font-size: 1rem; margin: 2.25rem 0 .75rem; }
  p { margin: .5rem 0; }
  .lede, .note, .empty { color: var(--muted); }
  .note { font-size: 13px; }
  table { width: 100%; border-collapse: collapse; background: var(--fg); background: transparent; font-variant-numeric: tabular-nums; }
  caption { text-align: left; font-weight: 600; padding-bottom: .5rem; }
  th, td { text-align: right; padding: .45rem .6rem; border-bottom: 1px solid var(--line); }
  th:first-child, td:first-child { text-align: left; }
  thead th { font-size: 12.5px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); font-weight: 600; }
  tbody th { font-weight: 500; }
  code { font: 13px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  svg { width: 100%; height: auto; color: var(--accent); }
  svg .axis { fill: var(--muted); font-size: 11px; }
  .blocked { border: 1px dashed var(--line); border-radius: 10px; padding: 1rem 1.15rem; }
  .blocked h2 { margin-top: 0; }
  .foot { margin-top: 2.5rem; padding-top: 1rem; border-top: 1px solid var(--line); font-size: 13px; color: var(--muted); }
</style>
</head>
<body>
<main>
  <h1>Usage counts</h1>
  <p class="lede">What the MCP endpoint at <code>/mcp</code> has been asked to do. Counts only: which tool was called, whether it worked, and how long it took. No input, no output, no IP address, no identifier, and no per-request record.</p>

  <h2>MCP endpoint</h2>
  ${mcp}

  <h2>Website</h2>
  <div class="blocked">
    <p><strong>Waiting on the Umami share link.</strong> Page views and tool usage on the site are counted by Umami, which is separate from these MCP counts. No numbers are shown here yet, and none are guessed.</p>
  </div>

  <p class="foot">Generated ${stats ? esc(stats.generatedAt) : 'now'}, server-side, from the <code>mcp_daily</code> table. Not indexed, not linked from the site, and not cached.</p>
</main>
</body>
</html>
`;
}

/** The /stats response: HTML, noindex, never cached. */
export async function handleStats(request: Request, db: UsageDb | undefined): Promise<Response> {
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD', ...headers } });
  let body: string;
  try {
    body = renderStatsPage(await collectStats(db));
  } catch (error) {
    body = renderStatsPage(null, error instanceof Error ? error.message : 'unknown error');
  }
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers });
}
