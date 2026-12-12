import { PDFDocument, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { fitInside, nUpLayout, nUpPdf, sheetOrder } from './pdfNup';

describe('which pages go on a sheet', () => {
  it('goes straight through, two at a time', () => {
    expect(sheetOrder(5, 'straight')).toEqual([[1, 2], [3, 4], [5]]);
  });
  it('folds as a booklet, outside in', () => {
    expect(sheetOrder(8, 'booklet')).toEqual([
      [8, 1],
      [2, 7],
      [6, 3],
      [4, 5],
    ]);
  });
});

describe('where each page sits', () => {
  const sheet = { width: 595, height: 842 };
  it('puts the first page top left and the second top right', () => {
    const [first, second] = nUpLayout([1, 2], sheet, 2, 1, 20, 10);
    expect(first).toEqual({ page: 1, x: 20, y: 20, width: 272.5, height: 802 });
    expect(second!.x).toBeCloseTo(20 + 272.5 + 10, 6);
  });
  it('starts a second row below the first', () => {
    const placed = nUpLayout([1, 2, 3, 4], sheet, 2, 2, 20, 10);
    expect(placed[2]!.y).toBeLessThan(placed[0]!.y);
    expect(placed[2]!.x).toBe(20);
  });
});

describe('fitting a page inside a cell', () => {
  it('keeps the shape rather than stretching', () => {
    expect(fitInside({ width: 200, height: 100 }, { width: 100, height: 100 })).toEqual({ width: 100, height: 100 });
    const tall = fitInside({ width: 200, height: 100 }, { width: 100, height: 400 });
    expect(tall.height).toBe(100);
    expect(tall.width).toBe(25);
  });
});

describe('building the imposed PDF', () => {
  it('puts two pages on each sheet', async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 3; i++) doc.addPage([595, 842]).drawRectangle({ x: 40, y: 40, width: 100, height: 100, color: rgb(0.2, 0.2, 0.2) });
    const out = await PDFDocument.load(await nUpPdf(await doc.save(), { columns: 2, rows: 1, order: 'straight', margin: 20, gap: 10 }));
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(0).getWidth()).toBe(595);
  });
  it('adds four sheets for a booklet of eight pages', async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 8; i++) doc.addPage([595, 842]).drawRectangle({ x: 40, y: 40, width: 100, height: 100, color: rgb(0.2, 0.2, 0.2) });
    const out = await PDFDocument.load(await nUpPdf(await doc.save(), { columns: 2, rows: 1, order: 'booklet', margin: 20, gap: 10 }));
    expect(out.getPageCount()).toBe(4);
  });
});
