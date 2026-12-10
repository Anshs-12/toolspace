/**
 * Per-day, per-tool call counts in D1, for the /stats page. The same numbers the
 * Analytics Engine counter writes, kept somewhere the page can read them: one row
 * per day and tool, incremented in place. Nothing else is stored: no input, no
 * output, no address, no identifier, and no per-request row.
 */

/** The part of a D1 prepared statement this module uses. */
export interface UsageStatement {
  bind(...values: unknown[]): UsageStatement;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
}

/** The D1 binding (wrangler.jsonc: USAGE_DB); absent until the database exists. */
export interface UsageDb {
  prepare(sql: string): UsageStatement;
}

/** One row per day and tool; the primary key makes the increment an upsert. */
export const USAGE_TABLE = `CREATE TABLE IF NOT EXISTS mcp_daily (
  day TEXT NOT NULL,
  tool TEXT NOT NULL,
  ok INTEGER NOT NULL DEFAULT 0,
  fail INTEGER NOT NULL DEFAULT 0,
  total_ms INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, tool)
)`;

const UPSERT = `INSERT INTO mcp_daily (day, tool, ok, fail, total_ms) VALUES (?1, ?2, ?3, ?4, ?5)
ON CONFLICT(day, tool) DO UPDATE SET ok = ok + excluded.ok, fail = fail + excluded.fail, total_ms = total_ms + excluded.total_ms`;

/** The UTC day a call belongs to, as YYYY-MM-DD. */
export function utcDay(ms: number = Date.now()): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** The UTC day `days` before this one, as YYYY-MM-DD. */
export function dayBefore(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Add one call to the day's row. Best effort throughout: a missing table is
 * created once and retried, and any other failure is swallowed, because counting
 * must never change, delay or break the answer a caller already got.
 */
export async function recordUsage(
  db: UsageDb | undefined,
  tool: string,
  ok: boolean,
  durationMs: number,
  now: number = Date.now(),
): Promise<void> {
  if (!db) return;
  const values = [utcDay(now), tool, ok ? 1 : 0, ok ? 0 : 1, Math.max(0, Math.round(durationMs))];
  try {
    await db.prepare(UPSERT).bind(...values).run();
  } catch {
    try {
      await db.prepare(USAGE_TABLE).run();
      await db.prepare(UPSERT).bind(...values).run();
    } catch {
      // Counting is optional; the tool's answer is not.
    }
  }
}
