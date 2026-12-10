/** Splitting one PDF into several, with pdf-lib doing the page copying. */
import { EncryptedPDFError, PDFDocument } from 'pdf-lib';

export type SplitMode = 'ranges' | 'every' | 'each' | 'extract';

export interface SplitPart {
  /** What to call the file: the source name plus what it holds. */
  name: string;
  bytes: Uint8Array;
  /** 1-based page numbers, in order. */
  pages: number[];
}

/**
 * Reads a list of page numbers and ranges ("1-3, 5, 8-10") into groups, one per
 * comma-separated part. Throws with a plain message when a number is not a
 * page of this document.
 */
export function parseRanges(input: string, pageCount: number): number[][] {
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) throw new Error('Type the pages to keep, like 1-3, 5');
  return parts.map((part) => {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) throw new Error(`"${part}" is not a page or a range like 4-7`);
    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    if (from < 1 || to < 1) throw new Error('Page numbers start at 1');
    if (from > to) throw new Error(`${part} runs backwards; write it as ${to}-${from}`);
    if (to > pageCount) throw new Error(`This PDF has ${pageCount} page${pageCount === 1 ? '' : 's'}, so ${to} is past the end`);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });
}

/** Reads a single list of pages ("1, 3-5") into one group, in the order typed. */
export function parsePageList(input: string, pageCount: number): number[] {
  return parseRanges(input, pageCount).flat();
}

const nameFor = (source: string, suffix: string) => `${source.replace(/\.pdf$/i, '')}-${suffix}.pdf`;

const rangeLabel = (pages: number[]) => (pages.length === 1 ? `page-${pages[0]}` : `pages-${pages[0]}-${pages[pages.length - 1]}`);

/**
 * Splits a PDF according to the plan. Every part is a new document with the
 * pages copied across, so nothing is re-encoded; a locked file is refused.
 */
export async function splitPdf(
  bytes: Uint8Array,
  plan: { mode: SplitMode; ranges?: string; every?: number; pages?: string },
  opts: { name?: string; now?: Date } = {},
): Promise<SplitPart[]> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (e instanceof EncryptedPDFError) throw new Error('This PDF is password-protected, so it cannot be split until it is unlocked');
    throw new Error('This file could not be read as a PDF');
  }
  const pageCount = doc.getPageCount();
  const source = opts.name ?? 'document.pdf';

  let groups: { pages: number[]; label: string }[];
  if (plan.mode === 'each') {
    groups = Array.from({ length: pageCount }, (_, i) => ({ pages: [i + 1], label: rangeLabel([i + 1]) }));
  } else if (plan.mode === 'every') {
    const every = Math.floor(plan.every ?? 0);
    if (!Number.isFinite(every) || every < 1) throw new Error('Pages per file has to be 1 or more');
    groups = [];
    for (let from = 1; from <= pageCount; from += every) {
      const pages = Array.from({ length: Math.min(every, pageCount - from + 1) }, (_, i) => from + i);
      groups.push({ pages, label: rangeLabel(pages) });
    }
  } else if (plan.mode === 'extract') {
    const pages = parsePageList(plan.pages ?? '', pageCount);
    if (!pages.length) throw new Error('Type the pages to keep, like 1, 3-5');
    groups = [{ pages, label: pages.length === 1 ? `page-${pages[0]}` : `pages-${pages.length}` }];
  } else {
    groups = parseRanges(plan.ranges ?? '', pageCount).map((pages) => ({ pages, label: rangeLabel(pages) }));
  }

  const now = opts.now ?? new Date();
  const parts: SplitPart[] = [];
  for (const group of groups) {
    const out = await PDFDocument.create();
    const copied = await out.copyPages(
      doc,
      group.pages.map((p) => p - 1),
    );
    for (const page of copied) out.addPage(page);
    out.setProducer('toolspace.tech');
    out.setCreator('toolspace.tech split PDF');
    out.setCreationDate(now);
    out.setModificationDate(now);
    parts.push({ name: nameFor(source, group.label), bytes: await out.save(), pages: group.pages });
  }
  return parts;
}
