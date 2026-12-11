import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDocument, PDFRawStream, degrees } from 'pdf-lib';
import { inflateSync } from 'node:zlib';
import { SHEETS, clampResizeMargin, clampSheet, fitPage, resizePdf, sheetSize } from './pdfResize';

/** Each page's own content stream, decoded. */
function pageStreams(doc: PDFDocument): string[] {
  return doc.getPages().map((page) => {
    const contents = page.node.Contents();
    const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
    return refs
      .map((ref) => doc.context.lookup(ref))
      .map((stream) => {
        if (!(stream instanceof PDFRawStream)) return '';
        const raw = Buffer.from(stream.getContents());
        try {
          return (raw[0] === 0x78 ? inflateSync(raw) : raw).toString('latin1');
        } catch {
          return raw.toString('latin1');
        }
      })
      .join('\n');
  });
}

/**
 * The scale and the move the content is wrapped in, read back out of the
 * stream. The last wrapper written is the first one applied, so the move comes
 * before the scale in the stream.
 */
function transform(stream: string): { scale: number; tx: number; ty: number } | null {
  const all = [...stream.matchAll(/(-?[\d.]+) 0 0 (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) cm/g)].map((m) => ({ a: Number(m[1]), e: Number(m[3]), f: Number(m[4]) }));
  const move = all.find((m) => m.a === 1);
  const scale = all.find((m) => m.a !== 1);
  if (!move || !scale) return null;
  return { scale: scale.a, tx: move.e, ty: move.f };
}

const NONE = { sheet: 'a4' as const, margin: 0 };

describe('resize settings', () => {
  it('keeps a typed sheet size and margin usable', () => {
    expect(clampSheet(10)).toBe(36);
    expect(clampSheet(9000)).toBe(2000);
    expect(clampSheet(Number.NaN)).toBe(595.28);
    expect(clampResizeMargin(-4)).toBe(0);
    expect(clampResizeMargin(400)).toBe(200);
    expect(clampResizeMargin(Number.NaN)).toBe(0);
  });

  it('knows the sheets it offers', () => {
    expect(sheetSize({ sheet: 'a4', margin: 0 })).toEqual({ width: SHEETS.a4.width, height: SHEETS.a4.height });
    expect(sheetSize({ sheet: 'letter', margin: 0 })).toEqual({ width: 612, height: 792 });
    expect(sheetSize({ sheet: 'custom', width: 400, height: 500, margin: 0 })).toEqual({ width: 400, height: 500 });
  });
});

describe('fitting a page to a sheet', () => {
  it('scales a page to fill the width, then centres it down the page', () => {
    // a wide page on an A4 sheet turned landscape: the width decides the scale
    const fit = fitPage({ x: 0, y: 0, width: 200, height: 100 }, 0, NONE);
    expect(fit.box).toEqual({ width: SHEETS.a4.height, height: SHEETS.a4.width });
    expect(fit.scale).toBeCloseTo(SHEETS.a4.height / 200, 4);
    expect(fit.translate.x).toBeCloseTo(0, 4);
    expect(fit.translate.y).toBeCloseTo((SHEETS.a4.width - 100 * fit.scale) / 2, 4);
  });

  it('keeps a landscape page landscape on a portrait sheet', () => {
    const fit = fitPage({ x: 0, y: 0, width: 400, height: 200 }, 0, { sheet: 'a4', margin: 0 });
    expect(fit.box).toEqual({ width: SHEETS.a4.height, height: SHEETS.a4.width });
    expect(fit.scale).toBeCloseTo(SHEETS.a4.height / 400, 4);
  });

  it('leaves the margin around the page', () => {
    const fit = fitPage({ x: 0, y: 0, width: 595.28, height: 841.89 }, 0, { sheet: 'a4', margin: 28 });
    expect(fit.scale).toBeCloseTo((595.28 - 56) / 595.28, 4);
    expect(fit.translate.x).toBeCloseTo(28, 4);
    // the width is what limits the scale, so the page is centred up and down
    expect(fit.translate.y).toBeCloseTo((841.89 - 841.89 * fit.scale) / 2, 4);
  });

  it('turns the box back for a page the reader rotates', () => {
    // a page stored landscape and turned a quarter: read as portrait, so the box
    // is written landscape and the reader turns it upright
    const fit = fitPage({ x: 0, y: 0, width: 200, height: 100 }, 90, NONE);
    expect(fit.box).toEqual({ width: SHEETS.a4.height, height: SHEETS.a4.width });
    // read upright the page is 100 wide and 200 tall, so its height limits the scale
    expect(fit.scale).toBeCloseTo(SHEETS.a4.height / 200, 4);
    // a half turn reads the same way round as no turn
    expect(fitPage({ x: 0, y: 0, width: 200, height: 100 }, 180, NONE).box).toEqual({ width: SHEETS.a4.height, height: SHEETS.a4.width });
  });

  it('takes the page own origin into account', () => {
    const fit = fitPage({ x: 100, y: 50, width: 200, height: 100 }, 0, NONE);
    expect(fit.translate.x).toBeCloseTo(-fit.scale * 100, 4);
    expect(fit.translate.y).toBeCloseTo((SHEETS.a4.width - fit.scale * 100) / 2 - fit.scale * 50, 4);
  });
});

describe('resizing a PDF', () => {
  it('puts every page on the sheet and scales what is on it', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 100]);
    doc.addPage([400, 200]);
    const out = await resizePdf(await doc.save(), { sheet: 'a4', margin: 0 });
    const read = await PDFDocument.load(out);
    expect(read.getPageCount()).toBe(2);
    for (const page of read.getPages()) {
      expect(page.getMediaBox()).toEqual({ x: 0, y: 0, width: SHEETS.a4.height, height: SHEETS.a4.width });
      expect(page.getCropBox()).toEqual({ x: 0, y: 0, width: SHEETS.a4.height, height: SHEETS.a4.width });
    }
    // each page carries its own scale, and the second is the smaller one
    const [first, second] = pageStreams(read).map(transform);
    expect(first!.scale).toBeCloseTo(SHEETS.a4.height / 200, 3);
    expect(second!.scale).toBeCloseTo(SHEETS.a4.height / 400, 3);
    // the content is moved so it sits in the middle of the new page
    expect(first!.ty).toBeCloseTo((SHEETS.a4.width - 100 * first!.scale) / 2, 3);
  });

  it('keeps a turned page turned, with the same size on screen', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([200, 100]);
    page.setRotation(degrees(90));
    const out = await resizePdf(await doc.save(), { sheet: 'a4', margin: 0 });
    const read = await PDFDocument.load(out);
    const done = read.getPage(0)!;
    expect(done.getRotation().angle).toBe(90);
    // read upright on an A4 sheet
    expect(done.getMediaBox()).toEqual({ x: 0, y: 0, width: SHEETS.a4.height, height: SHEETS.a4.width });
  });

  it('accepts a custom size', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 100]);
    const out = await resizePdf(await doc.save(), { sheet: 'custom', width: 300, height: 400, margin: 10 });
    const read = await PDFDocument.load(out);
    const box = read.getPage(0)!.getMediaBox();
    expect(box.width).toBeCloseTo(400, 2);
    expect(box.height).toBeCloseTo(300, 2);
    expect(transform(pageStreams(read)[0]!)!.scale).toBeCloseTo(Math.min((400 - 20) / 200, (300 - 20) / 100), 4);
  });
});
