/** Two or four pages of a PDF fitted onto each printed sheet. */
import { PDFDocument } from 'pdf-lib';

export interface PlacedPage {
  /** 1-based page in the source document. */
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The order pages go on sheets: straight through, or folded as a booklet. */
export type Order = 'straight' | 'booklet';

/**
 * Which source pages land on which sheet, in reading order for a booklet:
 * the outside of a folded sheet holds the last page and the first, and so on.
 */
export function sheetOrder(total: number, order: Order): number[][] {
  const pages = Array.from({ length: total }, (_, i) => i + 1);
  if (order === 'straight') {
    const sheets: number[][] = [];
    for (let i = 0; i < pages.length; i += 2) sheets.push(pages.slice(i, i + 2));
    return sheets;
  }
  const sheets: number[][] = [];
  for (let left = 1, right = total; left < right; left += 2, right -= 2) {
    // front of the sheet, then the back
    sheets.push([right, left]);
    if (left + 1 <= right - 1) sheets.push([left + 1, right - 1]);
  }
  return sheets;
}

/** Where each page sits on a sheet of this size, in a grid of `columns` by `rows`. */
export function nUpLayout(pages: number[], sheet: { width: number; height: number }, columns: number, rows: number, margin: number, gap: number): PlacedPage[] {
  const cellWidth = (sheet.width - margin * 2 - gap * (columns - 1)) / columns;
  const cellHeight = (sheet.height - margin * 2 - gap * (rows - 1)) / rows;
  return pages.map((page, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      page,
      x: margin + column * (cellWidth + gap),
      y: sheet.height - margin - (row + 1) * cellHeight - row * gap,
      width: cellWidth,
      height: cellHeight,
    };
  });
}

/** Fits a page of this shape inside a cell without stretching it. */
export function fitInside(cell: { width: number; height: number }, page: { width: number; height: number }): { width: number; height: number } {
  const scale = Math.min(cell.width / page.width, cell.height / page.height);
  return { width: page.width * scale, height: page.height * scale };
}

/** Builds the imposed PDF: each sheet holds the pages chosen for it. */
export async function nUpPdf(bytes: Uint8Array, opts: { columns: number; rows: number; order: Order; margin: number; gap: number; sheet?: { width: number; height: number } }): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const total = source.getPageCount();
  const first = source.getPage(0);
  const sheetSize = opts.sheet ?? { width: first.getWidth(), height: first.getHeight() };
  const perSheet = opts.columns * opts.rows;
  const chunks: number[][] = [];
  if (opts.order === 'straight') {
    for (let i = 0; i < total; i += perSheet) chunks.push(Array.from({ length: Math.min(perSheet, total - i) }, (_, k) => i + k + 1));
  } else {
    chunks.push(...sheetOrder(total, 'booklet'));
  }
  const embedded = await out.embedPages(source.getPages());
  for (const pages of chunks) {
    const sheet = out.addPage([sheetSize.width, sheetSize.height]);
    const placed = nUpLayout(pages, sheetSize, opts.columns, opts.rows, opts.margin, opts.gap);
    for (const spot of placed) {
      const page = embedded[spot.page - 1];
      if (!page) continue;
      const fitted = fitInside({ width: spot.width, height: spot.height }, { width: page.width, height: page.height });
      sheet.drawPage(page, {
        x: spot.x + (spot.width - fitted.width) / 2,
        y: spot.y + (spot.height - fitted.height) / 2,
        width: fitted.width,
        height: fitted.height,
      });
    }
  }
  return out.save();
}
