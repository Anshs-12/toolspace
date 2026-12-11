/**
 * Resizing: every page is scaled to fit a new page size, centred, and keeps its
 * own orientation. The scaling is written as a transform around the page's
 * existing content, so the text stays text and nothing is re-encoded.
 */
import { PDFDocument } from 'pdf-lib';
import { visibleSize } from './pdfPageNumbers';

/** The page sizes a document is usually printed on, in points (1/72 inch). */
export const SHEETS = {
  a4: { width: 595.28, height: 841.89, label: 'A4' },
  a5: { width: 419.53, height: 595.28, label: 'A5' },
  a3: { width: 841.89, height: 1190.55, label: 'A3' },
  letter: { width: 612, height: 792, label: 'Letter' },
  legal: { width: 612, height: 1008, label: 'Legal' },
} as const;

export type SheetName = keyof typeof SHEETS;

export interface ResizeOptions {
  /** A named sheet, or "custom" with a width and height. */
  sheet: SheetName | 'custom';
  /** Custom width and height, in points, when sheet is "custom". */
  width?: number;
  height?: number;
  /** Space left around the scaled page, in points. */
  margin: number;
}

export const MIN_SHEET = 36;
export const MAX_SHEET = 2000;

/** Keeps a typed sheet size inside what a page can be. */
export function clampSheet(size: number): number {
  if (!Number.isFinite(size)) return 595.28;
  return Math.min(MAX_SHEET, Math.max(MIN_SHEET, Math.round(size * 100) / 100));
}

/** Keeps a typed margin usable: it can never take the whole page. */
export function clampResizeMargin(margin: number): number {
  if (!Number.isFinite(margin)) return 0;
  return Math.min(200, Math.max(0, Math.round(margin * 10) / 10));
}

/** The sheet the pages are built on, before each page's own orientation is applied. */
export function sheetSize(opts: ResizeOptions): { width: number; height: number } {
  if (opts.sheet === 'custom') return { width: clampSheet(opts.width ?? 595.28), height: clampSheet(opts.height ?? 841.89) };
  const sheet = SHEETS[opts.sheet];
  return { width: sheet.width, height: sheet.height };
}

/**
 * What one page becomes: the new page box, the scale, and where the scaled
 * content starts. Worked out in the page's own coordinates, with the box turned
 * for a page that is rotated a quarter or half turn.
 */
export interface PageFit {
  /** The new page box, in points. */
  box: { width: number; height: number };
  /** How much the content is scaled by. */
  scale: number;
  /** Where the scaled content starts, in the page's own coordinates. */
  translate: { x: number; y: number };
}

export function fitPage(
  page: { x: number; y: number; width: number; height: number },
  rotation: number,
  opts: ResizeOptions,
): PageFit {
  const shown = visibleSize({ width: page.width, height: page.height }, rotation);
  const sheet = sheetSize(opts);
  const margin = clampResizeMargin(opts.margin);
  // The page keeps the way round it is read: a landscape page stays landscape.
  const landscape = shown.width > shown.height;
  const target = landscape ? { width: Math.max(sheet.width, sheet.height), height: Math.min(sheet.width, sheet.height) } : { width: Math.min(sheet.width, sheet.height), height: Math.max(sheet.width, sheet.height) };
  const inner = { width: Math.max(1, target.width - margin * 2), height: Math.max(1, target.height - margin * 2) };
  const scale = Math.min(inner.width / shown.width, inner.height / shown.height);
  // A quarter or half turn is applied by the reader after the content, so the
  // box the content is written into is the target turned back.
  const turn = ((rotation % 360) + 360) % 360;
  const box = turn === 90 || turn === 270 ? { width: target.height, height: target.width } : { width: target.width, height: target.height };
  return {
    box,
    scale,
    translate: {
      x: (box.width - scale * page.width) / 2 - scale * page.x,
      y: (box.height - scale * page.height) / 2 - scale * page.y,
    },
  };
}

/** Puts every page on the new size, and gives back the document. */
export async function resizePdf(bytes: Uint8Array, opts: ResizeOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  for (const page of doc.getPages()) {
    const media = page.getMediaBox();
    const fit = fitPage(media, page.getRotation().angle, opts);
    // Each call wraps the content already there, so the last call is applied
    // first: scale the content, then move it to where it belongs.
    page.scaleContent(fit.scale, fit.scale);
    page.translateContent(fit.translate.x, fit.translate.y);
    page.setMediaBox(0, 0, fit.box.width, fit.box.height);
    page.setCropBox(0, 0, fit.box.width, fit.box.height);
  }
  return doc.save();
}
