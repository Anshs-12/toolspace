/** Laying several pictures out on one page: a grid of cells, flowed onto more pages. */
import { PAGE_SIZES, type Orientation, type PageSizeName } from './pdfImages';

export type GridFit = 'fit' | 'fill';

/** A rectangle in PDF points, from the bottom-left corner of the page. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where one picture goes on its page: the cell it belongs to, and the picture itself. */
export interface GridSlot {
  cell: Rect;
  image: Rect;
  /** True when the picture is larger than its cell and has to be clipped to it. */
  clip: boolean;
}

export interface GridPage {
  width: number;
  height: number;
  slots: GridSlot[];
}

export interface GridOptions {
  columns: number;
  rows: number;
  fit: GridFit;
  size: PageSizeName;
  orientation: Orientation;
  margin: number;
}

/**
 * Plans the pages: cells are equal shares of the sheet inside the margins,
 * pictures fill them in reading order (left to right, top to bottom), and what
 * does not fit on a page continues on the next one.
 *
 * `fit` keeps the whole picture inside its cell, centred, so nothing is lost.
 * `fill` covers the cell and clips the overflow, so the grid has no gaps.
 */
export function planGrid(images: { width: number; height: number }[], opts: GridOptions): GridPage[] {
  const { columns, rows, margin } = opts;
  if (!Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1) throw new Error('A grid needs at least one column and one row');
  // 16 by 16 is the ceiling: on A4 with small margins a cell is then about 12 mm
  // wide and 18 mm tall, which is about as small as a picture stays readable.
  if (columns > 16 || rows > 16) throw new Error('That is more cells than a page can hold usefully; keep to 16 columns and 16 rows');
  if (!images.length) throw new Error('There is nothing to put in the PDF');

  const sheet = PAGE_SIZES[opts.size];
  const landscape = opts.orientation === 'landscape';
  const width = landscape ? sheet.height : sheet.width;
  const height = landscape ? sheet.width : sheet.height;
  const pad = Math.max(0, margin);
  const area = { width: Math.max(1, width - pad * 2), height: Math.max(1, height - pad * 2) };
  const cellWidth = area.width / columns;
  const cellHeight = area.height / rows;

  const perPage = columns * rows;
  const pages: GridPage[] = [];
  for (let start = 0; start < images.length; start += perPage) {
    const chunk = images.slice(start, start + perPage);
    const slots = chunk.map((img, i) => {
      const column = i % columns;
      const row = Math.floor(i / columns);
      const cell: Rect = { x: pad + column * cellWidth, y: height - pad - (row + 1) * cellHeight, width: cellWidth, height: cellHeight };
      if (img.width <= 0 || img.height <= 0) throw new Error('An image needs a width and a height above zero');
      const scale = opts.fit === 'fill' ? Math.max(cell.width / img.width, cell.height / img.height) : Math.min(cell.width / img.width, cell.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const image: Rect = { x: cell.x + (cell.width - w) / 2, y: cell.y + (cell.height - h) / 2, width: w, height: h };
      return { cell, image, clip: opts.fit === 'fill' };
    });
    pages.push({ width, height, slots });
  }
  return pages;
}
