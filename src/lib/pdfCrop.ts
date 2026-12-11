/**
 * Cropping: the margins are taken off the page as a reader sees it, and the
 * crop box is set on the page, so every viewer shows the trimmed page and the
 * content underneath is still there if the crop is ever widened again.
 */
import { PDFDocument } from 'pdf-lib';
import { toPageSpace, visibleSize } from './pdfPageNumbers';

/** How much comes off each edge, in points, as the page is read. */
export interface CropMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A margin has to leave a page worth reading; 0 is allowed, 2000 is not. */
export const MAX_MARGIN = 2000;

/** Keeps a typed margin usable. */
export function clampMargin(margin: number): number {
  if (!Number.isFinite(margin)) return 0;
  return Math.min(MAX_MARGIN, Math.max(0, Math.round(margin * 10) / 10));
}

/** How wide and tall the page looks once the margins are taken off. */
export function keptSize(size: { width: number; height: number }, margins: CropMargins): { width: number; height: number } {
  return {
    width: size.width - clampMargin(margins.left) - clampMargin(margins.right),
    height: size.height - clampMargin(margins.top) - clampMargin(margins.bottom),
  };
}

/** True when the margins would leave nothing of the page. */
export function emptiesPage(size: { width: number; height: number }, margins: CropMargins): boolean {
  const kept = keptSize(size, margins);
  return kept.width < 1 || kept.height < 1;
}

/**
 * The crop box for a page: the reader's frame, minus the margins, mapped back
 * onto the page. A page turned a quarter turn has its reader's top along a
 * different edge, so the box is worked out where the reader sees it and then
 * taken to the page's own coordinates.
 */
export function cropBox(size: { width: number; height: number }, rotation: number, margins: CropMargins): Box | null {
  const shown = visibleSize(size, rotation);
  const kept = keptSize(shown, margins);
  if (kept.width < 1 || kept.height < 1) return null;
  const left = clampMargin(margins.left);
  const bottom = clampMargin(margins.bottom);
  const corners = [
    { x: left, y: bottom },
    { x: left + kept.width, y: bottom },
    { x: left, y: bottom + kept.height },
    { x: left + kept.width, y: bottom + kept.height },
  ].map((corner) => toPageSpace(corner, shown, size, rotation));
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Trims every page and gives back the document. */
export async function cropPdf(bytes: Uint8Array, margins: CropMargins): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  for (const page of doc.getPages()) {
    // A page that already carries a smaller crop box keeps what it had: the
    // margins come off what the reader currently sees.
    const current = page.getCropBox();
    const rotation = page.getRotation().angle;
    const box = cropBox({ width: current.width, height: current.height }, rotation, margins);
    if (!box) throw new Error('Those margins would leave nothing of the page');
    page.setCropBox(current.x + box.x, current.y + box.y, box.width, box.height);
  }
  return doc.save();
}
