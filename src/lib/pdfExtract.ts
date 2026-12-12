/** Copying chosen pages into a PDF of their own. */
import { PDFDocument } from 'pdf-lib';
import { parsePageList } from './pdfSplit';

export interface ExtractResult {
  bytes: Uint8Array;
  /** 1-based pages that were copied, in the order asked for. */
  pages: number[];
}

/**
 * Copies the pages named in `list` ("2-4, 7") into a new document, in the order
 * they are listed. The first page of the new file is the first page asked for.
 */
export async function extractPages(bytes: Uint8Array, list: string, total: number): Promise<ExtractResult> {
  const pages = list.trim() ? parsePageList(list, total) : Array.from({ length: total }, (_, i) => i + 1);
  if (!pages.length) throw new Error('Those page numbers are not in this PDF');
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, pages.map((page) => page - 1));
  copied.forEach((page) => out.addPage(page));
  return { bytes: await out.save(), pages };
}

export function extractedName(source: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-pages.pdf`;
}
