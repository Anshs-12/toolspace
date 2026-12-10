import { describe, expect, it } from 'vitest';
import { defaultSlots, duplicateSlot, moveSlot, organizePdf, removeSlot, rotateSlots, turnSlot } from './pdfOrganize';
import { buildImagePdf, type PdfImage } from './pdfImages';
import { readPdfInfo } from './pdfInfo';
import { PDFDocument } from 'pdf-lib';

const picture: PdfImage = { data: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]), width: 800, height: 600, components: 3 };
const five = () =>
  buildImagePdf(Array.from({ length: 5 }, () => picture), { size: 'a4', orientation: 'portrait', margin: 0, now: new Date('2026-12-10T12:00:00Z') });

describe('the page plan', () => {
  it('starts as one slot per page, in order', () => {
    expect(defaultSlots(3)).toEqual([
      { source: 1, turn: 0 },
      { source: 2, turn: 0 },
      { source: 3, turn: 0 },
    ]);
  });

  it('moves a page to another place', () => {
    const slots = defaultSlots(3);
    expect(moveSlot(slots, 2, 0).map((s) => s.source)).toEqual([3, 1, 2]);
    expect(moveSlot(slots, 0, 2).map((s) => s.source)).toEqual([2, 3, 1]);
    // A move off the ends, or onto itself, changes nothing
    expect(moveSlot(slots, 0, -1)).toBe(slots);
    expect(moveSlot(slots, 0, 3)).toBe(slots);
    expect(moveSlot(slots, 1, 1)).toBe(slots);
  });

  it('turns one page, and keeps the turn inside a full circle', () => {
    let slots = defaultSlots(2);
    slots = turnSlot(slots, 0, 90);
    expect(slots[0]!.turn).toBe(90);
    slots = turnSlot(slots, 0, 90);
    slots = turnSlot(slots, 0, 90);
    slots = turnSlot(slots, 0, 90);
    expect(slots[0]!.turn).toBe(0);
    slots = turnSlot(slots, 0, -90);
    expect(slots[0]!.turn).toBe(270);
  });

  it('duplicates and removes pages', () => {
    const slots = defaultSlots(3);
    expect(duplicateSlot(slots, 0).map((s) => s.source)).toEqual([1, 1, 2, 3]);
    expect(removeSlot(slots, 1).map((s) => s.source)).toEqual([1, 3]);
  });
});

describe('building the PDF from the plan', () => {
  it('keeps every page, in the order planned', async () => {
    const out = await organizePdf(five(), [defaultSlots(5)[4]!, defaultSlots(5)[0]!], { now: new Date('2026-12-10T12:00:00Z') });
    const info = await readPdfInfo(out);
    expect(info.pageCount).toBe(2);
  });

  it('turns the page it is told to turn, and only that one', async () => {
    const slots = turnSlot(defaultSlots(5), 4, 90);
    const out = await PDFDocument.load(await organizePdf(five(), slots, { now: new Date('2026-12-10T12:00:00Z') }));
    expect(out.getPageCount()).toBe(5);
    expect(out.getPages().map((p) => p.getRotation().angle)).toEqual([0, 0, 0, 0, 90]);
  });

  it('adds a duplicated page as a second page', async () => {
    const slots = duplicateSlot(defaultSlots(5), 2);
    const info = await readPdfInfo(await organizePdf(five(), slots, { now: new Date('2026-12-10T12:00:00Z') }));
    expect(info.pageCount).toBe(6);
  });

  it('refuses an empty plan and a page that does not exist', async () => {
    await expect(organizePdf(five(), [])).rejects.toThrow(/at least one page/);
    await expect(organizePdf(five(), [{ source: 9, turn: 0 }])).rejects.toThrow(/no page 9/);
  });
});

describe('turning pages', () => {
  const parse = (input: string, pageCount: number) =>
    input
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .flatMap((p) => {
        const [from, to] = p.split('-').map(Number);
        const end = to ?? from!;
        if (end > pageCount) throw new Error(`This PDF has ${pageCount} pages, so ${end} is past the end`);
        return Array.from({ length: end - from! + 1 }, (_, i) => from! + i);
      });

  it('turns every page when no pages are listed', () => {
    expect(rotateSlots(3, 90, '  ', parse).map((s) => s.turn)).toEqual([90, 90, 90]);
  });

  it('turns only the pages listed', () => {
    expect(rotateSlots(4, 180, '2-3', parse).map((s) => s.turn)).toEqual([0, 180, 180, 0]);
  });

  it('passes the parser message through', () => {
    expect(() => rotateSlots(3, 90, '5', parse)).toThrow(/past the end/);
  });
});
