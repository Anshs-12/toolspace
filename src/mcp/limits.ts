/**
 * Input bounds for the MCP tools. Every tool has a finite ceiling so one
 * request can never ask for unbounded work: how much text a tool accepts, how
 * large a request body /mcp reads, and how much text a tool may return.
 */
export const LIMITS = {
  /** Characters (UTF-16 code units) a tool's `text` argument may hold. */
  textChars: 200_000,
  /** Bytes of request body /mcp reads before refusing the request. */
  bodyBytes: 300_000,
  /** Characters any single tool result may contain. */
  outputChars: 400_000,
  /** Rows a JSON → CSV conversion may write. */
  csvRows: 5_000,
  /** Lines the line tools may return. */
  lines: 20_000,
} as const;
