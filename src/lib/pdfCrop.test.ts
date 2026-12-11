import { describe, expect, it } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { clampMargin, cropBox, cropPdf, emptiesPage, keptSize } from './pdfCrop';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

describe('crop margins', () => {
  it('keeps a typed margin inside what a page can carry', () => {
    expect(clampMargin(-5)).toBe(0);
    expect(clampMargin(9999)).toBe(2000);
    expect(clampMargin(Number.NaN)).toBe(0);
    expect(clampMargin(12.34)).toBe(12.3);
  });

  it('works out what is left of the page', () => {
    const size = { width: 595, height: 842 };
    expect(keptSize(size, { top: 10, right: 20, bottom: 30, left: 40 })).toEqual({ width: 535, height: 802 });
    expect(emptiesPage(size, { top: 900, right: 0, bottom: 0, left: 0 })).toBe(true);
    expect(emptiesPage(size, NONE)).toBe(false);
  });

  it('takes the margins off the page as it is read, not as it is stored', () => {
    const size = { width: 595, height: 842 };
    // upright: left and bottom decide where the box starts
    expect(cropBox(size, 0, { top: 10, right: 20, bottom: 30, left: 40 })).toEqual({ x: 40, y: 30, width: 535, height: 802 });
    // a quarter turn: the reader's top is the page's right edge
    expect(cropBox(size, 90, { top: 100, right: 0, bottom: 0, left: 0 })).toEqual({ x: 0, y: 0, width: 495, height: 842 });
    // and the reader's left edge is the page's top edge
    expect(cropBox(size, 90, { top: 0, right: 0, bottom: 0, left: 50 })).toEqual({ x: 0, y: 0, width: 595, height: 792 });
    // half a turn swaps both ends
    expect(cropBox(size, 180, { top: 0, right: 0, bottom: 0, left: 40 })).toEqual({ x: 0, y: 0, width: 555, height: 842 });
    // nothing left is refused rather than written
    expect(cropBox(size, 0, { top: 900, right: 0, bottom: 0, left: 0 })).toBeNull();
  });
});

describe('cropping a PDF', () => {
  it('sets a crop box on every page and keeps the page itself', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    const out = await cropPdf(await doc.save(), { top: 50, right: 30, bottom: 70, left: 10 });
    const read = await PDFDocument.load(out);
    expect(read.getPageCount()).toBe(2);
    for (const page of read.getPages()) {
      expect(page.getCropBox()).toEqual({ x: 10, y: 70, width: 555, height: 722 });
      // the page's own size is untouched: the crop is a window onto it
      expect(page.getSize()).toEqual({ width: 595, height: 842 });
    }
  });

  it('crops a turned page by what the reader sees', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    page.setRotation(degrees(90));
    const out = await cropPdf(await doc.save(), { top: 100, right: 0, bottom: 0, left: 0 });
    const read = await PDFDocument.load(out);
    expect(read.getPage(0)!.getCropBox()).toEqual({ x: 0, y: 0, width: 495, height: 842 });
  });

  it('refuses margins that would leave nothing', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    await expect(cropPdf(await doc.save(), { top: 800, right: 0, bottom: 100, left: 0 })).rejects.toThrow(/nothing of the page/);
  });
});
