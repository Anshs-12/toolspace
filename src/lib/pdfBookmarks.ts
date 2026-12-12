/** Splitting a PDF at its own bookmarks, one file per top-level section. */
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, PDFString } from 'pdf-lib';

export interface Bookmark {
  title: string;
  /** 1-based page the bookmark points at. */
  page: number;
}

export interface Section {
  title: string;
  /** 1-based pages, inclusive. */
  from: number;
  to: number;
}

/** The page a destination points at, or 0 when it cannot be read. */
function pageOfDest(dest: unknown, pages: PDFRef[]): number {
  const array = dest instanceof PDFArray ? dest : null;
  const target = array?.get(0);
  if (!(target instanceof PDFRef)) return 0;
  const at = pages.findIndex((ref) => ref.toString() === target.toString());
  return at < 0 ? 0 : at + 1;
}

/** Reads the top-level bookmarks, in order, with the page each one points at. */
export async function readBookmarks(bytes: Uint8Array): Promise<Bookmark[]> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const pages = doc.getPages().map((page) => page.ref);
  const outlines = doc.catalog.lookupMaybe(PDFName.of('Outlines'), PDFDict);
  if (!outlines) return [];
  const out: Bookmark[] = [];
  let item = outlines.lookupMaybe(PDFName.of('First'), PDFDict);
  let guard = 0;
  while (item && guard++ < 500) {
    const title = item.lookupMaybe(PDFName.of('Title'), PDFString)?.decodeText() ?? '';
    const dest = item.lookupMaybe(PDFName.of('Dest'), PDFArray) ?? item.lookupMaybe(PDFName.of('A'), PDFDict)?.lookupMaybe(PDFName.of('D'), PDFArray);
    const page = dest ? pageOfDest(dest, pages) : 0;
    if (title && page) out.push({ title: title.trim(), page });
    item = item.lookupMaybe(PDFName.of('Next'), PDFDict);
  }
  return out;
}

/** The page ranges each bookmark covers, ending where the next one starts. */
export function sectionRanges(bookmarks: Bookmark[], total: number): Section[] {
  const sorted = [...bookmarks].filter((bookmark) => bookmark.page >= 1 && bookmark.page <= total).sort((a, b) => a.page - b.page);
  return sorted.map((bookmark, at) => ({
    title: bookmark.title,
    from: bookmark.page,
    to: at + 1 < sorted.length ? sorted[at + 1]!.page - 1 : total,
  }));
}

/** A file name for one section: the PDF's name, the section title, the pages. */
export function sectionName(source: string, section: Section): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  const title = section.title.replace(/[^\w\d -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'section';
  return `${base}-${title}-${section.from}-${section.to}.pdf`;
}

/** One PDF per section, each holding its own pages. */
export async function splitAtBookmarks(bytes: Uint8Array, source: string): Promise<{ name: string; bytes: Uint8Array; section: Section }[]> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = doc.getPageCount();
  const sections = sectionRanges(await readBookmarks(bytes), total);
  const out: { name: string; bytes: Uint8Array; section: Section }[] = [];
  for (const section of sections) {
    if (section.to < section.from) continue;
    const part = await PDFDocument.create();
    const wanted = Array.from({ length: section.to - section.from + 1 }, (_, i) => section.from - 1 + i);
    const copied = await part.copyPages(doc, wanted);
    copied.forEach((page) => part.addPage(page));
    out.push({ name: sectionName(source, section), bytes: await part.save(), section });
  }
  return out;
}
