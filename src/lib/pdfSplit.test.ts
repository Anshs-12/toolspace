import { describe, expect, it } from 'vitest';
import { parsePageList, parseRanges, splitPdf } from './pdfSplit';
import { buildImagePdf, type PdfImage } from './pdfImages';
import { readPdfInfo } from './pdfInfo';

const picture: PdfImage = { data: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]), width: 800, height: 600, components: 3 };
const five = () => buildImagePdf(Array.from({ length: 5 }, () => picture), { size: 'a4', orientation: 'portrait', margin: 0, now: new Date('2026-12-10T12:00:00Z') });

describe('reading the page numbers people type', () => {
  it('reads ranges and single pages into groups', () => {
    expect(parseRanges('1-3, 5', 10)).toEqual([
      [1, 2, 3],
      [5],
    ]);
    expect(parseRanges('2, 4-5, 9', 10)).toEqual([[2], [4, 5], [9]]);
    expect(parseRanges(' 7 ', 10)).toEqual([[7]]);
  });

  it('reads one list of pages in the order typed', () => {
    expect(parsePageList('3, 1-2', 5)).toEqual([3, 1, 2]);
  });

  it('says plainly what is wrong with the input', () => {
    expect(() => parseRanges('', 10)).toThrow(/Type the pages/);
    expect(() => parseRanges('one', 10)).toThrow(/is not a page or a range/);
    expect(() => parseRanges('5-2', 10)).toThrow(/runs backwards/);
    expect(() => parseRanges('0', 10)).toThrow(/start at 1/);
    expect(() => parseRanges('11', 10)).toThrow(/has 10 pages/);
  });
});

describe('splitting a PDF', () => {
  it('gives every page its own file', async () => {
    const parts = await splitPdf(five(), { mode: 'each' }, { name: 'report.pdf' });
    expect(parts).toHaveLength(5);
    expect(parts[0]!.name).toBe('report-page-1.pdf');
    expect(parts[4]!.pages).toEqual([5]);
    expect((await readPdfInfo(parts[4]!.bytes)).pageCount).toBe(1);
  });

  it('splits every N pages, with a short last file', async () => {
    const parts = await splitPdf(five(), { mode: 'every', every: 2 }, { name: 'report.pdf' });
    expect(parts.map((p) => p.pages.length)).toEqual([2, 2, 1]);
    expect(parts[2]!.name).toBe('report-page-5.pdf');
    expect((await readPdfInfo(parts[1]!.bytes)).pageCount).toBe(2);
  });

  it('makes one file per range', async () => {
    const parts = await splitPdf(five(), { mode: 'ranges', ranges: '1-2, 4' }, { name: 'report.pdf' });
    expect(parts.map((p) => p.pages)).toEqual([[1, 2], [4]]);
    expect(parts.map((p) => p.name)).toEqual(['report-pages-1-2.pdf', 'report-page-4.pdf']);
  });

  it('extracts the pages you ask for into one file', async () => {
    const parts = await splitPdf(five(), { mode: 'extract', pages: '2-4' }, { name: 'report.pdf' });
    expect(parts).toHaveLength(1);
    expect(parts[0]!.pages).toEqual([2, 3, 4]);
    expect(parts[0]!.name).toBe('report-pages-3.pdf');
    const info = await readPdfInfo(parts[0]!.bytes);
    expect(info.pageCount).toBe(3);
    expect(info.metadata.producer).toBe('toolspace.tech');
  });

  it('refuses a page past the end, a bad count, and a file that is not a PDF', async () => {
    await expect(splitPdf(five(), { mode: 'extract', pages: '9' })).rejects.toThrow(/has 5 pages/);
    await expect(splitPdf(five(), { mode: 'every', every: 0 })).rejects.toThrow(/1 or more/);
    await expect(splitPdf(new TextEncoder().encode('nope'), { mode: 'each' })).rejects.toThrow(/could not be read as a PDF/);
  });
});
