/** Putting a signature picture onto the pages of a PDF, in the corner chosen. */
import { PDFDocument } from 'pdf-lib';

export type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface SignatureBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where a signature of this width sits on a page, clear of the edge by the margin. */
export function signatureBox(page: { width: number; height: number }, width: number, margin: number, corner: Corner, aspect: number): SignatureBox {
  const height = width * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.4);
  const left = corner === 'bottom-left' || corner === 'top-left';
  const top = corner === 'top-right' || corner === 'top-left';
  return {
    x: left ? margin : Math.max(margin, page.width - width - margin),
    y: top ? Math.max(margin, page.height - height - margin) : margin,
    width,
    height,
  };
}

export type Where = 'last' | 'first' | 'all' | number;

/** The 1-based page numbers a signature goes on. */
export function pagesToSign(where: Where, total: number): number[] {
  if (total < 1) return [];
  if (where === 'all') return Array.from({ length: total }, (_, i) => i + 1);
  if (where === 'first') return [1];
  if (where === 'last') return [total];
  const page = Math.round(where);
  return page >= 1 && page <= total ? [page] : [];
}

/** Draws the signature image onto the chosen pages. */
export async function signPdf(bytes: Uint8Array, png: Uint8Array, opts: { where: Where; width: number; margin: number; corner: Corner }): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const image = await doc.embedPng(png);
  const aspect = image.height / image.width;
  for (const number of pagesToSign(opts.where, doc.getPageCount())) {
    const page = doc.getPage(number - 1);
    const { width, height } = page.getSize();
    const box = signatureBox({ width, height }, opts.width, opts.margin, opts.corner, aspect);
    page.drawImage(image, { x: box.x, y: box.y, width: box.width, height: box.height });
  }
  return doc.save();
}
