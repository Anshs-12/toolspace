/** Writing a line of text, or a box, onto a chosen page of a PDF. */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface AnnotateOptions {
  /** 1-based page to write on. */
  page: number;
  text: string;
  /** Where the text sits, as a share of the page from the left and from the top. */
  across: number;
  down: number;
  size: number;
  /** Hex colour such as #b91c1c. */
  colour: string;
  /** Draw a filled box behind the text, in this colour, when set. */
  box: string | null;
}

/** "#b91c1c" as red, green and blue from 0 to 1. */
export function hexColour(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value)) return { r: 0, g: 0, b: 0 };
  return { r: ((value >> 16) & 255) / 255, g: ((value >> 8) & 255) / 255, b: (value & 255) / 255 };
}

/** Where the text starts, in points from the bottom left, for the share asked for. */
export function textOrigin(page: { width: number; height: number }, across: number, down: number, size: number): { x: number; y: number } {
  const share = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  return { x: share(across) * page.width, y: page.height - share(down) * page.height - size };
}

/** Writes the text, and the box behind it, onto the page. */
export async function annotatePdf(bytes: Uint8Array, opts: AnnotateOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const page = pages[Math.min(pages.length, Math.max(1, Math.round(opts.page))) - 1];
  if (!page) throw new Error('That page is not in this PDF');
  const { width, height } = page.getSize();
  const at = textOrigin({ width, height }, opts.across, opts.down, opts.size);
  if (opts.box) {
    const padding = opts.size * 0.4;
    const textWidth = font.widthOfTextAtSize(opts.text, opts.size);
    const colour = hexColour(opts.box);
    page.drawRectangle({
      x: Math.max(0, at.x - padding),
      y: Math.max(0, at.y - padding),
      width: Math.min(width, textWidth + padding * 2),
      height: opts.size + padding * 2,
      color: rgb(colour.r, colour.g, colour.b),
      opacity: 1,
    });
  }
  const ink = hexColour(opts.colour);
  page.drawText(opts.text, { x: at.x, y: at.y, size: opts.size, font, color: rgb(ink.r, ink.g, ink.b) });
  return doc.save();
}

export function annotatedName(source: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-marked.pdf`;
}
