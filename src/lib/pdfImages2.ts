/** Pulling the JPEG pictures that are already inside a PDF back out of it. */
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';

export interface EmbeddedImage {
  /** Where it was first seen, for the file name. */
  index: number;
  width: number;
  height: number;
  bytes: Uint8Array;
  /** 1-based pages it appears on. */
  pages: number[];
}

/** The filter or filters a stream declares, as plain names. */
function filters(dict: PDFDict): string[] {
  const filter = dict.get(PDFName.of('Filter'));
  if (!filter) return [];
  if (filter instanceof PDFName) return [filter.asString()];
  if (filter instanceof PDFArray) return filter.asArray().map((item) => (item instanceof PDFName ? item.asString() : ''));
  return [];
}

function number(dict: PDFDict, key: string): number {
  const value = dict.get(PDFName.of(key));
  return value instanceof PDFNumber ? value.asNumber() : 0;
}

/**
 * Every image stored as a JPEG inside the PDF. Those bytes are already a JPEG
 * file, so they are copied out untouched; images compressed any other way are
 * skipped rather than re-encoded.
 */
export async function extractJpegs(bytes: Uint8Array): Promise<EmbeddedImage[]> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const found = new Map<string, EmbeddedImage>();
  const pages = doc.getPages();
  pages.forEach((page, index) => {
    const resources = page.node.Resources();
    const xobjects = resources?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (!xobjects) return;
    for (const [, ref] of xobjects.entries()) {
      const stream = doc.context.lookup(ref);
      if (!(stream instanceof PDFRawStream)) continue;
      const dict = stream.dict;
      if (dict.get(PDFName.of('Subtype'))?.toString() !== '/Image') continue;
      if (!filters(dict).includes('/DCTDecode')) continue;
      const key = ref.toString();
      const page = index + 1;
      const already = found.get(key);
      if (already) {
        if (!already.pages.includes(page)) already.pages.push(page);
        continue;
      }
      found.set(key, {
        index: found.size + 1,
        width: number(dict, 'Width'),
        height: number(dict, 'Height'),
        bytes: stream.contents,
        pages: [page],
      });
    }
  });
  return [...found.values()];
}

/** "report.pdf" and image 2 becomes "report-image-2.jpg". */
export function imageName(source: string, index: number): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-image-${index}.jpg`;
}
