import { describe, expect, it } from 'vitest';
import { mergePdfs, pdfPageCount } from './pdfMerge';
import { buildImagePdf, type PdfImage } from './pdfImages';
import { readPdfInfo } from './pdfInfo';

const picture: PdfImage = { data: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]), width: 800, height: 600, components: 3 };
const sheet = (size: 'a4' | 'letter' | 'legal', pages: number) =>
  buildImagePdf(
    Array.from({ length: pages }, () => picture),
    { size, orientation: 'portrait', margin: 0, now: new Date('2026-12-10T12:00:00Z') },
  );

describe('merging PDFs', () => {
  it('joins the pages in the order the files were given', async () => {
    const a4 = sheet('a4', 2);
    const letter = sheet('letter', 1);
    const legal = sheet('legal', 2);
    const merged = await mergePdfs([
      { name: 'a.pdf', bytes: a4 },
      { name: 'b.pdf', bytes: letter },
      { name: 'c.pdf', bytes: legal },
    ]);
    expect(merged.pageCount).toBe(5);
    expect(merged.sources).toEqual([
      { name: 'a.pdf', pages: 2 },
      { name: 'b.pdf', pages: 1 },
      { name: 'c.pdf', pages: 2 },
    ]);
    const info = await readPdfInfo(merged.bytes);
    expect(info.pageCount).toBe(5);
    // Each source keeps its own sheet, in order
    expect(info.pages.map((p) => Math.round(p.width))).toEqual([595, 595, 612, 612, 612]);
  });

  it('writes its own producer and keeps the pages as they were', async () => {
    const merged = await mergePdfs([{ name: 'a.pdf', bytes: sheet('a4', 1) }], { title: 'Board pack', now: new Date('2026-12-10T12:00:00Z') });
    const info = await readPdfInfo(merged.bytes);
    expect(info.metadata.producer).toBe('toolspace.tech');
    expect(info.metadata.title).toBe('Board pack');
    expect(info.pageCount).toBe(1);
  });

  it('counts pages without changing the file', async () => {
    expect(await pdfPageCount(sheet('a4', 3))).toBe(3);
  });

  it('refuses a file that is not a PDF, naming it', async () => {
    await expect(mergePdfs([{ name: 'notes.pdf', bytes: new TextEncoder().encode('hello') }])).rejects.toThrow(/notes\.pdf could not be read as a PDF/);
  });

  it('refuses to merge nothing', async () => {
    await expect(mergePdfs([])).rejects.toThrow(/nothing to merge/);
  });
});
