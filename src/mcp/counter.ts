/**
 * Aggregate usage counting for the MCP endpoint: one Analytics Engine data
 * point per tool call, holding the tool's name, whether it worked, a duration
 * bucket, and the time the point was written (Analytics Engine stamps that).
 *
 * Nothing else is written. Not the input, not the result, not the caller's IP
 * address, user agent or any identifier, and no per-request id: the rows only
 * ever answer "how many calls did this tool get, and did they work".
 */
export interface DataPoint {
  indexes?: string[];
  blobs?: string[];
  doubles?: number[];
}

/** The Workers Analytics Engine binding (wrangler.jsonc: MCP_USAGE). */
export interface CounterBinding {
  writeDataPoint(point: DataPoint): void;
}

export interface CounterEnv {
  MCP_USAGE?: CounterBinding;
}

/** Four duration buckets: under 10 ms, under 100 ms, under 1 s, and the rest. */
export function durationBucket(ms: number): number {
  if (ms < 10) return 0;
  if (ms < 100) return 1;
  if (ms < 1000) return 2;
  return 3;
}

/**
 * Record one tool call. Never throws and never waits: counting is best effort,
 * and a counter problem must not change the answer a caller already got.
 */
export function countToolCall(env: CounterEnv | undefined, tool: string, ok: boolean, durationMs: number): void {
  try {
    env?.MCP_USAGE?.writeDataPoint({
      indexes: [tool],
      blobs: [tool, ok ? 'ok' : 'fail'],
      doubles: [durationBucket(durationMs)],
    });
  } catch {
    // Ignored on purpose: the tool result has already been decided.
  }
}
