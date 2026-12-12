/** Comparing two PDFs by their text: what was added, what was removed. */
import { extractText } from './pdfText';

export interface DiffLine {
  kind: 'same' | 'add' | 'del';
  text: string;
}

export interface CompareResult {
  identical: boolean;
  added: number;
  removed: number;
  lines: DiffLine[];
  /** Lines that changed, with the surrounding context lines. */
  changed: DiffLine[];
}

/**
 * A line-by-line comparison. The longest common subsequence of the two sets of
 * lines is what stayed the same; everything else is an addition or a removal.
 */
export function diffLines(before: string[], after: string[]): DiffLine[] {
  const rows = before.length;
  const cols = after.length;
  const table: number[][] = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      table[i]![j] = before[i] === after[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (before[i] === after[j]) {
      out.push({ kind: 'same', text: before[i]! });
      i++;
      j++;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      out.push({ kind: 'del', text: before[i]! });
      i++;
    } else {
      out.push({ kind: 'add', text: after[j]! });
      j++;
    }
  }
  while (i < rows) out.push({ kind: 'del', text: before[i++]! });
  while (j < cols) out.push({ kind: 'add', text: after[j++]! });
  return out;
}

/** The changed lines with a couple of unchanged lines around them. */
export function withContext(lines: DiffLine[], around = 1): DiffLine[] {
  const keep = new Set<number>();
  lines.forEach((line, at) => {
    if (line.kind === 'same') return;
    for (let i = Math.max(0, at - around); i <= Math.min(lines.length - 1, at + around); i++) keep.add(i);
  });
  return lines.filter((_, at) => keep.has(at));
}

/** Reads both documents and compares their text, page by page. */
export async function comparePdfs(before: Uint8Array, after: Uint8Array): Promise<CompareResult> {
  const first = await extractText(before, { keepLineBreaks: true });
  const second = await extractText(after, { keepLineBreaks: true });
  const flatten = (pages: { page: number; text: string }[]) => pages.flatMap((page) => [`--- Page ${page.page} ---`, ...page.text.split('\n').map((line) => line.trimEnd())]);
  const lines = diffLines(flatten(first.pages), flatten(second.pages));
  const added = lines.filter((line) => line.kind === 'add').length;
  const removed = lines.filter((line) => line.kind === 'del').length;
  return { identical: added === 0 && removed === 0, added, removed, lines, changed: withContext(lines) };
}
