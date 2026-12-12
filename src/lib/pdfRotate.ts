/** Turning chosen pages of a PDF on their side. */
import { PDFDocument, degrees } from 'pdf-lib';
import { parsePageList } from './pdfSplit';

/** The rotation a page has now, in degrees. */
export function currentRotation(page: { getRotation: () => { angle: number } }): number {
  const angle = Math.round(page.getRotation().angle) % 360;
  return angle < 0 ? angle + 360 : angle;
}

/** The angle after turning this far, kept within one turn. */
export function turnedFrom(current: number, turn: number): number {
  const next = (Math.round(current) + Math.round(turn)) % 360;
  return next < 0 ? next + 360 : next;
}

/** Which pages to turn: the listed ones, or every page when the list is empty. */
export function pagesToTurn(list: string, total: number): number[] {
  return list.trim() ? parsePageList(list, total) : Array.from({ length: total }, (_, i) => i + 1);
}

/** Turns the chosen pages by this much, adding to whatever they already have. */
export async function rotatePages(bytes: Uint8Array, list: string, turn: number): Promise<{ bytes: Uint8Array; pages: number[] }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const chosen = pagesToTurn(list, pages.length);
  for (const number of chosen) {
    const page = pages[number - 1];
    if (!page) continue;
    page.setRotation(degrees(turnedFrom(currentRotation(page), turn)));
  }
  return { bytes: await doc.save(), pages: chosen };
}

export function rotatedName(source: string): string {
  return `${source.replace(/\.pdf$/i, '') || 'document'}-rotated.pdf`;
}
