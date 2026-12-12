/**
 * Turning a PDF's text layer into Markdown. There is no structure in a PDF
 * beyond where each run of text sits, so headings are guessed from type size
 * and paragraphs from line spacing. The page says so.
 */
import { baseOptions, pdfjs } from './pdfRender';

export interface MdLine {
  text: string;
  /** The height of the type, in points. */
  height: number;
  /** Distance from the top of the page, in points. */
  top: number;
}

/** One line of text on a page, with the size it was set in. */
export function linesFromItems(items: { str: string; transform: number[]; height: number }[]): MdLine[] {
  const rows = new Map<number, { runs: { x: number; text: string }[]; height: number }>();
  for (const item of items) {
    if (!item.str.trim()) continue;
    const top = Math.round(item.transform[5] ?? 0);
    const key = Math.round(top / 2) * 2;
    const row = rows.get(key) ?? { runs: [], height: 0 };
    // runs on one line are read left to right, whatever order the file stores them in
    row.runs.push({ x: item.transform[4] ?? 0, text: item.str });
    row.height = Math.max(row.height, item.height ?? 0);
    rows.set(key, row);
  }
  return [...rows.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([top, row]) => ({
      text: row.runs
        .sort((a, b) => a.x - b.x)
        .map((run) => run.text)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
      height: row.height,
      top,
    }));
}

/** The size most of the text is set in, which is treated as body text. */
export function bodyHeight(lines: MdLine[]): number {
  const sizes = lines.map((line) => Math.round(line.height * 10) / 10).filter((size) => size > 0);
  if (!sizes.length) return 0;
  const counts = new Map<number, number>();
  sizes.forEach((size) => counts.set(size, (counts.get(size) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]![0];
}

/** Markdown for one page's lines: big type becomes a heading, the rest a paragraph. */
export function markdownForLines(lines: MdLine[], body: number, headingBase = 1): string {
  const out: string[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) out.push(paragraph.join(' '));
    paragraph = [];
  };
  for (const line of lines) {
    if (!line.text) continue;
    const ratio = body > 0 ? line.height / body : 1;
    if (ratio >= 1.6) {
      flush();
      out.push(`${'#'.repeat(Math.min(3, headingBase + 1))} ${line.text}`);
    } else if (ratio >= 1.25) {
      flush();
      out.push(`${'#'.repeat(Math.min(3, headingBase))} ${line.text}`);
    } else {
      paragraph.push(line.text);
    }
  }
  flush();
  return out.join('\n\n');
}

/** Reads every page and writes Markdown for the document. */
export async function pdfToMarkdown(bytes: Uint8Array, onPage?: (page: number, total: number) => void): Promise<string> {
  const lib = await pdfjs();
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  try {
    const parts: string[] = [];
    for (let number = 1; number <= doc.numPages; number++) {
      onPage?.(number, doc.numPages);
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      const items = content.items
        .filter((item) => 'str' in item)
        .map((item) => {
          const run = item as { str: string; transform: number[]; height: number };
          return { str: run.str, transform: run.transform, height: run.height };
        });
      const lines = linesFromItems(items);
      const body = bodyHeight(lines);
      const markdown = markdownForLines(lines, body);
      if (number > 1 && markdown) parts.push('---');
      if (markdown) parts.push(markdown);
      page.cleanup();
    }
    return parts.join('\n\n');
  } finally {
    void task.destroy();
  }
}

export function markdownName(source: string): string {
  return `${source.replace(/\.pdf$/i, '') || 'document'}.md`;
}
