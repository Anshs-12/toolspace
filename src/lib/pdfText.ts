/**
 * PDF to text: pdf.js reads each page's text layer and this file turns the
 * pieces into plain text. No new library, and the file never leaves the tab.
 */
import { parsePageList } from './pdfSplit';
import { baseOptions, pdfjs } from './pdfRender';

/** One page's text. */
export interface TextPage {
  page: number;
  text: string;
}

/** How pages are separated in the saved file. */
export type PageMark = 'none' | 'label' | 'formfeed';

/** A piece of a page's text as pdf.js hands it over. */
export interface TextPiece {
  str: string;
  hasEOL?: boolean;
}

/**
 * Turns a page's pieces into text. pdf.js reports the line ends it found, so
 * keeping them gives back the page's own line breaks; dropping them gives one
 * flowing line per page.
 */
export function joinPieces(pieces: TextPiece[], keepLineBreaks: boolean): string {
  let out = '';
  for (const piece of pieces) {
    out += piece.str;
    if (piece.hasEOL) out += keepLineBreaks ? '\n' : ' ';
  }
  return out
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The text of every page, with the page separation asked for. */
export function joinPages(pages: TextPage[], mark: PageMark): string {
  if (mark === 'formfeed') return pages.map((page) => page.text).join('\f');
  if (mark === 'label') return pages.map((page) => `--- Page ${page.page} ---\n${page.text}`).join('\n\n');
  return pages.map((page) => page.text).join('\n\n');
}

/** What the file is called when it is saved. */
export function textFileName(source: string): string {
  return `${source.replace(/\.pdf$/i, '')}.txt`;
}

/** Reads the text out of the chosen pages. */
export async function extractText(bytes: Uint8Array, opts: { pages?: string; keepLineBreaks: boolean }): Promise<{ pages: TextPage[]; total: number }> {
  const lib = await pdfjs();
  // pdf.js takes the buffer it is given, so it gets a copy
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  try {
    const total = doc.numPages;
    const chosen = opts.pages?.trim() ? parsePageList(opts.pages, total) : Array.from({ length: total }, (_, i) => i + 1);
    const pages: TextPage[] = [];
    for (const number of chosen) {
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      pages.push({ page: number, text: joinPieces(content.items as TextPiece[], opts.keepLineBreaks) });
      page.cleanup();
    }
    return { pages, total };
  } finally {
    void task.destroy();
  }
}
