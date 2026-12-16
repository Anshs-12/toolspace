import { useEffect, useRef, useState } from 'react';

/** The one URL every section page points an MCP client at. */
const MCP_URL = 'https://toolspace.tech/mcp';

/**
 * The MCP endpoint, as a quiet row under a section's tool grid. Same cell everywhere
 * it appears, so the endpoint is findable from any section without competing with the
 * tools above it: one kicker that links to the MCP page, the URL, one line of copy, and
 * a copy button. Small type on purpose.
 */
export function McpCell() {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MCP_URL);
    } catch {
      // No clipboard permission: the old selection trick still works inside a click.
      const el = document.createElement('textarea');
      el.value = MCP_URL;
      document.body.append(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setDone(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1400);
  };

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  return (
    <section aria-label="MCP endpoint" className="mt-10 rounded-xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <a
          href="/mcp/"
          className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          MCP
        </a>
        <code className="bg-transparent px-0 font-mono text-[12.5px] break-all text-foreground">{MCP_URL}</code>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy the MCP endpoint"
          className="ml-auto shrink-0 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold text-foreground/85 transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          {done ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-1.5 text-[12.5px] leading-[1.45] text-muted-foreground">
        One URL, Streamable HTTP, no key. Point a client at it and the tools are callable.
      </p>
    </section>
  );
}
