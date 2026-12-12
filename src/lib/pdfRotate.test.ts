import { PDFDocument, degrees, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { currentRotation, pagesToTurn, rotatePages, rotatedName, turnedFrom } from './pdfRotate';

describe('angles', () => {
  it('adds a turn and wraps around', () => {
    expect(turnedFrom(0, 90)).toBe(90);
    expect(turnedFrom(270, 180)).toBe(90);
    expect(turnedFrom(0, -90)).toBe(270);
  });
  it('reads a page that has been turned before', () => {
    expect(currentRotation({ getRotation: () => ({ angle: -90 }) })).toBe(270);
    expect(currentRotation({ getRotation: () => ({ angle: 450 }) })).toBe(90);
  });
});

describe('which pages', () => {
  it('takes a list, or all of them when it is empty', () => {
    expect(pagesToTurn('2-3', 5)).toEqual([2, 3]);
    expect(pagesToTurn('', 3)).toEqual([1, 2, 3]);
  });
});

describe('turning pages', () => {
  it('turns only the pages asked for, and adds to what they had', async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 3; i++) doc.addPage([595, 842]).drawRectangle({ x: 5, y: 5, width: 20, height: 20, color: rgb(0, 0, 0) });
    doc.getPage(0).setRotation(degrees(90));
    const out = await rotatePages(await doc.save(), '2', 90);
    expect(out.pages).toEqual([2]);
    const turned = await PDFDocument.load(out.bytes);
    expect(currentRotation(turned.getPage(0))).toBe(90);
    expect(currentRotation(turned.getPage(1))).toBe(90);
  });
  it('names the copy', () => {
    expect(rotatedName('doc.pdf')).toBe('doc-rotated.pdf');
  });
});
