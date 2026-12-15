import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * A thing drawn on top of a page: a text box, or a block that covers what is
 * already there. Coordinates are fractions of the page (0-1, top-left origin) so
 * they survive zooming, and become PDF points only when the file is built.
 */
export interface Mark {
  id: string;
  /** Index in the workspace's page order, not the page number in the source file. */
  page: number;
  kind: 'text' | 'cover';
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  /** Font size in points. */
  size: number;
  /** #rrggbb */
  color: string;
}

const hex = (value: string) => {
  const clean = value.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full.slice(0, 6) || '000000', 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Draws the marks onto the pages of an already-arranged document. */
export async function applyMarks(pdf: Uint8Array, marks: Mark[]): Promise<Uint8Array> {
  if (!marks.length) return pdf;
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  for (const mark of marks) {
    const page = pages[mark.page];
    if (!page) continue;
    const { width, height } = page.getSize();
    if (mark.kind === 'cover') {
      page.drawRectangle({
        x: mark.x * width,
        y: (1 - mark.y - mark.h) * height,
        width: mark.w * width,
        height: mark.h * height,
        color: rgb(1, 1, 1),
      });
      continue;
    }
    const size = Math.max(4, mark.size);
    const lines: string[] = [];
    for (const paragraph of mark.text.split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > mark.w * width && line) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }
      lines.push(line);
    }
    lines.forEach((line, index) => {
      // The box's top edge is where the first line sits; each line steps down by its leading
      page.drawText(line, {
        x: mark.x * width,
        y: (1 - mark.y) * height - size - index * size * 1.25,
        size,
        font,
        color: hex(mark.color),
      });
    });
  }
  return doc.save();
}

/** Where the page numbers go, and what they start at. */
export interface Numbering {
  on: boolean;
  position: 'bottom-center' | 'bottom-right' | 'top-center';
  start: number;
  size: number;
}

/** Stamps a number on every page of an arranged document. */
export async function applyNumbers(pdf: Uint8Array, numbering: Numbering): Promise<Uint8Array> {
  if (!numbering.on) return pdf;
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.getPages().forEach((page, index) => {
    const label = String(numbering.start + index);
    const { width, height } = page.getSize();
    const size = Math.max(6, numbering.size);
    const textWidth = font.widthOfTextAtSize(label, size);
    const x = numbering.position === 'bottom-right' ? width - textWidth - 36 : (width - textWidth) / 2;
    const y = numbering.position === 'top-center' ? height - size - 24 : 24;
    page.drawText(label, { x, y, size, font, color: rgb(0.15, 0.15, 0.15) });
  });
  return doc.save();
}
