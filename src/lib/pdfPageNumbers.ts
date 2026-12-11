/**
 * Page numbers: the label is worked out here, pdf-lib draws it into each page's
 * own content stream, so the numbers are part of the page rather than a layer
 * on top of it.
 */
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { parsePageList } from './pdfSplit';

/** Where the label sits, measured from the page's edge before any rotation. */
export type NumberPosition = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right';

/** How much the label says: "7", "7 of 20", or "Page 7". */
export type NumberFormat = 'number' | 'numberOf' | 'pageNumber';

export type NumberFont = 'Helvetica' | 'Times' | 'Courier';

export interface PageNumberOptions {
  format: NumberFormat;
  position: NumberPosition;
  /** The number given to the first page it stamps, so a range can carry on counting. */
  startAt: number;
  fontSize: number;
  /** Gap between the label and the page edge, in points. */
  margin: number;
  font: NumberFont;
  /** Pages to stamp, 1-based, as typed; every page when empty. */
  pages?: string;
}

const FONT_NAMES: Record<NumberFont, StandardFonts> = {
  Helvetica: StandardFonts.Helvetica,
  Times: StandardFonts.TimesRoman,
  Courier: StandardFonts.Courier,
};

export const MIN_FONT_SIZE = 6;
export const MAX_FONT_SIZE = 48;

/** Keeps a typed size inside something a page can carry. */
export function clampFontSize(size: number): number {
  if (!Number.isFinite(size)) return 11;
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)));
}

/** Keeps the gap from the edge inside the page's own margins. */
export function clampMargin(margin: number): number {
  if (!Number.isFinite(margin)) return 28;
  return Math.min(120, Math.max(0, Math.round(margin)));
}

/**
 * The label for one page. `number` is the label's own number, already offset by
 * `startAt`; `total` is how many pages the document has.
 */
export function pageNumberText(format: NumberFormat, number: number, total: number): string {
  if (format === 'numberOf') return `${number} of ${total}`;
  if (format === 'pageNumber') return `Page ${number}`;
  return String(number);
}

/** The pages a run stamps, in order, and the label number each one gets. */
export function numberPlan(pageCount: number, opts: Pick<PageNumberOptions, 'pages' | 'startAt'>): { page: number; number: number }[] {
  const chosen = opts.pages?.trim() ? parsePageList(opts.pages, pageCount) : Array.from({ length: pageCount }, (_, i) => i + 1);
  const startAt = Number.isFinite(opts.startAt) ? Math.trunc(opts.startAt) : 1;
  return chosen.map((page, index) => ({ page, number: startAt + index }));
}

/** Where the label's left edge and baseline sit on a page of this size. */
export function labelPosition(
  position: NumberPosition,
  page: { width: number; height: number },
  textWidth: number,
  fontSize: number,
  margin: number,
): { x: number; y: number } {
  const gap = clampMargin(margin);
  const left = gap;
  const centre = (page.width - textWidth) / 2;
  const right = page.width - textWidth - gap;
  const bottom = gap;
  const top = page.height - gap - fontSize;
  switch (position) {
    case 'bottom-left':
      return { x: left, y: bottom };
    case 'bottom-right':
      return { x: right, y: bottom };
    case 'top-left':
      return { x: left, y: top };
    case 'top-right':
      return { x: right, y: top };
    case 'top-center':
      return { x: centre, y: top };
    default:
      return { x: centre, y: bottom };
  }
}

/**
 * A page's own width and height as a reader sees it: a page turned 90 or 270
 * degrees is wider than it is tall on screen, and the label has to agree.
 */
export function visibleSize(size: { width: number; height: number }, rotation: number): { width: number; height: number } {
  const turn = ((rotation % 360) + 360) % 360;
  return turn === 90 || turn === 270 ? { width: size.height, height: size.width } : size;
}

/**
 * Turns a point in the reader's frame into the page's own coordinates, so a
 * label placed at the bottom centre lands there on a turned page too.
 */
export function toPageSpace(
  spot: { x: number; y: number },
  shown: { width: number; height: number },
  own: { width: number; height: number },
  rotation: number,
): { x: number; y: number } {
  const turn = ((rotation % 360) + 360) % 360;
  if (turn === 90) return { x: spot.y, y: own.height - spot.x };
  if (turn === 180) return { x: own.width - spot.x, y: own.height - spot.y };
  if (turn === 270) return { x: own.width - spot.y, y: spot.x };
  return spot;
}

/** Stamps the chosen pages and gives back the whole document. */
export async function addPageNumbers(bytes: Uint8Array, opts: PageNumberOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(FONT_NAMES[opts.font] ?? StandardFonts.Helvetica);
  const size = clampFontSize(opts.fontSize);
  const total = doc.getPageCount();
  const pages = doc.getPages();
  for (const { page: number, number: label } of numberPlan(total, opts)) {
    const page = pages[number - 1];
    if (!page) continue;
    const text = pageNumberText(opts.format, label, total);
    const width = font.widthOfTextAtSize(text, size);
    const rotation = page.getRotation().angle;
    const shown = visibleSize(page.getSize(), rotation);
    const spot = labelPosition(opts.position, shown, width, size, opts.margin);
    // A turned page's own coordinates are not the reader's, so the label is
    // placed in the reader's frame and turned back onto the page.
    const own = toPageSpace(spot, shown, page.getSize(), rotation);
    page.drawText(text, { x: own.x, y: own.y, size, font, color: rgb(0, 0, 0), rotate: degrees(-rotation) });
  }
  return doc.save();
}
