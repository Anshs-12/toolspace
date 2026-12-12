import { PDFDocument, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { markBox, markPdf, markSize, markedName } from './pdfImageMark';

const PNG = Uint8Array.from(
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAFklEQVR4nGP8z8Dwn4GBgYGJAQ0AACPQAR8l0o0iAAAAAElFTkSuQmCC', 'base64'),
);

describe('placing a mark', () => {
  const page = { width: 595, height: 842 };
  it('centres it when asked', () => {
    expect(markBox(page, { width: 100, height: 50 }, 'centre', 20)).toEqual({ x: 247.5, y: 396, width: 100, height: 50 });
  });
  it('keeps it clear of the edge in a corner', () => {
    expect(markBox(page, { width: 100, height: 50 }, 'bottom-right', 20)).toEqual({ x: 475, y: 20, width: 100, height: 50 });
    expect(markBox(page, { width: 100, height: 50 }, 'top-left', 20)).toEqual({ x: 20, y: 772, width: 100, height: 50 });
  });
  it('sizes it as a share of the page width, keeping its shape', () => {
    expect(markSize(page, { width: 200, height: 100 }, 0.5)).toEqual({ width: 297.5, height: 148.75 });
    expect(markSize(page, { width: 200, height: 100 }, 5).width).toBe(595);
  });
});

describe('drawing the mark', () => {
  it('adds the picture to every page', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]).drawRectangle({ x: 10, y: 10, width: 50, height: 50, color: rgb(0.1, 0.1, 0.1) });
    doc.addPage([595, 842]).drawRectangle({ x: 10, y: 10, width: 50, height: 50, color: rgb(0.1, 0.1, 0.1) });
    const out = await markPdf(await doc.save(), { bytes: PNG, type: 'png' }, { corner: 'centre', share: 0.3, opacity: 0.4, margin: 20 });
    const marked = await PDFDocument.load(out);
    expect(marked.getPageCount()).toBe(2);
    expect(Buffer.from(out).toString('latin1')).toContain('/Image');
  });
  it('names the copy', () => {
    expect(markedName('doc.pdf', 'logo')).toBe('doc-logo.pdf');
  });
});
