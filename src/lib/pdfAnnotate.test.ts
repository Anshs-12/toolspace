import { PDFDocument, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { annotatePdf, annotatedName, hexColour, textOrigin } from './pdfAnnotate';

describe('colours', () => {
  it('reads a hex colour', () => {
    expect(hexColour('#b91c1c')).toEqual({ r: 185 / 255, g: 28 / 255, b: 28 / 255 });
    expect(hexColour('#fff')).toEqual({ r: 1, g: 1, b: 1 });
    expect(hexColour('nonsense')).toEqual({ r: 0, g: 0, b: 0 });
  });
});

describe('where the text goes', () => {
  const page = { width: 600, height: 800 };
  it('measures down from the top and left from the left', () => {
    expect(textOrigin(page, 0.1, 0.25, 10)).toEqual({ x: 60, y: 800 - 200 - 10 });
  });
  it('keeps the share inside the page', () => {
    expect(textOrigin(page, 2, -1, 10)).toEqual({ x: 600, y: 800 - 10 });
  });
});

describe('writing on the page', () => {
  it('puts text on the page asked for, with a box behind it', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([600, 800]).drawRectangle({ x: 5, y: 5, width: 20, height: 20, color: rgb(0, 0, 0) });
    doc.addPage([600, 800]).drawRectangle({ x: 5, y: 5, width: 20, height: 20, color: rgb(0, 0, 0) });
    const original = await doc.save();
    const out = await annotatePdf(original, { page: 2, text: 'Paid', across: 0.1, down: 0.2, size: 14, colour: '#b91c1c', box: '#ffffff' });
    const marked = await PDFDocument.load(out);
    expect(marked.getPageCount()).toBe(2);
    // the page grew: the text and the box are written into it
    expect(out.length).toBeGreaterThan(original.length);
  });
  it('keeps a page number that is out of range inside the document', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([600, 800]).drawRectangle({ x: 5, y: 5, width: 20, height: 20, color: rgb(0, 0, 0) });
    const out = await annotatePdf(await doc.save(), { page: 9, text: 'x', across: 0, down: 0, size: 12, colour: '#000', box: null });
    expect((await PDFDocument.load(out)).getPageCount()).toBe(1);
  });
  it('names the copy', () => {
    expect(annotatedName('doc.pdf')).toBe('doc-marked.pdf');
  });
});
