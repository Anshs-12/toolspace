import { PDFDocument, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { extractPages, extractedName } from './pdfExtract';

async function fivePages(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < 5; i++) doc.addPage([595, 842]).drawRectangle({ x: 10, y: 10, width: 40 + i, height: 40, color: rgb(0, 0, 0) });
  return doc.save();
}

describe('extracting pages', () => {
  it('copies the pages asked for, in that order', async () => {
    const { bytes, pages } = await extractPages(await fivePages(), '3, 1', 5);
    expect(pages).toEqual([3, 1]);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });
  it('takes a range', async () => {
    const { pages } = await extractPages(await fivePages(), '2-4', 5);
    expect(pages).toEqual([2, 3, 4]);
  });
  it('refuses an empty list', async () => {
    await expect(extractPages(await fivePages(), '9', 5)).rejects.toThrow();
  });
  it('names the copy', () => {
    expect(extractedName('doc.pdf')).toBe('doc-pages.pdf');
  });
});
