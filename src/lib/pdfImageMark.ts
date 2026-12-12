/** An image stamped onto every page, such as a logo or a scanned signature block. */
import { PDFDocument } from 'pdf-lib';

export type MarkCorner = 'centre' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

/** Where a mark of this size goes on the page. */
export function markBox(page: { width: number; height: number }, mark: { width: number; height: number }, corner: MarkCorner, margin: number): { x: number; y: number; width: number; height: number } {
  const left = corner === 'bottom-left' || corner === 'top-left';
  const top = corner === 'top-right' || corner === 'top-left';
  const x = corner === 'centre' ? (page.width - mark.width) / 2 : left ? margin : Math.max(margin, page.width - mark.width - margin);
  const y = corner === 'centre' ? (page.height - mark.height) / 2 : top ? Math.max(margin, page.height - mark.height - margin) : margin;
  return { x, y, width: mark.width, height: mark.height };
}

/** The mark's size on the page: a share of the page width, keeping its shape. */
export function markSize(page: { width: number }, image: { width: number; height: number }, share: number): { width: number; height: number } {
  const width = page.width * Math.min(1, Math.max(0.02, share));
  return { width, height: (image.height / image.width) * width };
}

/** Draws the picture over every page at the opacity chosen. */
export async function markPdf(bytes: Uint8Array, picture: { bytes: Uint8Array; type: 'png' | 'jpeg' }, opts: { corner: MarkCorner; share: number; opacity: number; margin: number }): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const image = picture.type === 'png' ? await doc.embedPng(picture.bytes) : await doc.embedJpg(picture.bytes);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const size = markSize({ width }, { width: image.width, height: image.height }, opts.share);
    const box = markBox({ width, height }, size, opts.corner, opts.margin);
    page.drawImage(image, { x: box.x, y: box.y, width: box.width, height: box.height, opacity: Math.min(1, Math.max(0.02, opts.opacity)) });
  }
  return doc.save();
}

export function markedName(source: string, suffix: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-${suffix}.pdf`;
}
