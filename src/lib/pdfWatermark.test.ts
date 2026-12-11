import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, degrees } from 'pdf-lib';
import { inflateSync } from 'node:zlib';
import { addWatermark, centreAnchor, clampOpacity, clampScale, clampSize, drawnHeight, watermarkSpots } from './pdfWatermark';

/** A plain PDF to mark: `pages` blank A4 pages, the first `turned` of them rotated. */
async function blank(pages = 3, turned = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([595, 842]);
    if (i < turned) page.setRotation(degrees(90));
  }
  return doc.save();
}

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

/** The text drawn on each page, from pdf-lib's hex strings. */
function drawnText(doc: PDFDocument): string[] {
  return pageStreams(doc).map((stream) =>
    [...stream.matchAll(/<([0-9A-Fa-f]+)> Tj/g)].map((m) => Buffer.from(m[1]!, 'hex').toString('latin1')).join('|'),
  );
}

/** The alpha each page's own graphics state asks for, read from its resources. */
function alphas(doc: PDFDocument): number[] {
  const out: number[] = [];
  for (const page of doc.getPages()) {
    const states = page.node.Resources()?.lookup(PDFName.of('ExtGState'), PDFDict);
    if (!states) continue;
    for (const [, value] of states.entries()) {
      const state = doc.context.lookup(value, PDFDict);
      const ca = state?.get(PDFName.of('ca'));
      if (ca instanceof PDFNumber) out.push(ca.asNumber());
    }
  }
  return out;
}

/** The size of every image the document stores (an image is a stream, its size in the stream's dict). */
function images(doc: PDFDocument): { width: number; height: number }[] {
  const out: { width: number; height: number }[] = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFRawStream ? obj.dict : obj instanceof PDFDict ? obj : null;
    if (!dict || dict.get(PDFName.of('Subtype'))?.toString() !== '/Image') continue;
    const width = dict.get(PDFName.of('Width'));
    const height = dict.get(PDFName.of('Height'));
    if (width instanceof PDFNumber && height instanceof PDFNumber) out.push({ width: width.asNumber(), height: height.asNumber() });
  }
  return out;
}

/** A 1x1 PNG, enough to prove an uploaded mark is embedded. */
const ONE_PIXEL = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64'));

describe('watermark settings', () => {
  it('keeps a typed size, opacity and scale usable', () => {
    expect(clampSize(2)).toBe(8);
    expect(clampSize(400)).toBe(120);
    expect(clampSize(Number.NaN)).toBe(48);
    expect(clampOpacity(0)).toBe(0.05);
    expect(clampOpacity(9)).toBe(1);
    expect(clampOpacity(Number.NaN)).toBe(0.2);
    expect(clampOpacity(0.333)).toBe(0.33);
    expect(clampScale(0)).toBe(0.1);
    expect(clampScale(3)).toBe(1);
    expect(clampScale(Number.NaN)).toBe(0.5);
  });

  it('puts one mark in the middle, or a grid of them across the page', () => {
    const box = { width: 600, height: 800 };
    expect(watermarkSpots(box, 'centre')).toEqual([{ x: 300, y: 400 }]);
    const tiled = watermarkSpots(box, 'tile');
    expect(tiled).toHaveLength(12);
    // every mark is inside the page, in the middle of its own cell
    expect(tiled.every((s) => s.x > 0 && s.x < box.width && s.y > 0 && s.y < box.height)).toBe(true);
    expect(tiled[0]).toEqual({ x: 100, y: 100 });
    expect(new Set(tiled.map((s) => `${s.x},${s.y}`)).size).toBe(12);
  });

  it('sits the anchor back from the middle by half the mark, in the mark own frame', () => {
    expect(centreAnchor({ x: 300, y: 400 }, 100, 20, 0)).toEqual({ x: 250, y: 390 });
    // a quarter turn: the width now runs up the page
    const turned = centreAnchor({ x: 300, y: 400 }, 100, 20, 90);
    expect(turned.x).toBeCloseTo(310, 6);
    expect(turned.y).toBeCloseTo(350, 6);
    // any angle keeps the anchor the same distance from the middle
    for (const angle of [0, 45, 90]) {
      const spot = centreAnchor({ x: 300, y: 400 }, 120, 30, angle);
      expect(Math.hypot(spot.x - 300, spot.y - 400)).toBeCloseTo(Math.hypot(60, 15), 6);
    }
    expect(drawnHeight(100)).toBeCloseTo(70, 6);
  });
});

describe('adding a watermark', () => {
  it('draws the text into every page, at the opacity asked for', async () => {
    const out = await addWatermark(await blank(3), {
      kind: 'text',
      text: 'CONFIDENTIAL',
      size: 48,
      colour: 'grey',
      opacity: 0.2,
      angle: 45,
      layout: 'centre',
    });
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
    expect(drawnText(doc)).toEqual(['CONFIDENTIAL', 'CONFIDENTIAL', 'CONFIDENTIAL']);
    expect(alphas(doc).map((a) => Math.round(a * 100) / 100)).toContain(0.2);
  });

  it('tiles the mark across the page when asked', async () => {
    const out = await addWatermark(await blank(1), {
      kind: 'text',
      text: 'DRAFT',
      size: 24,
      colour: 'red',
      opacity: 0.3,
      angle: 45,
      layout: 'tile',
    });
    const doc = await PDFDocument.load(out);
    expect(drawnText(doc)).toEqual(['DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT|DRAFT']);
  });

  it('marks a page that is turned sideways too, and keeps its own orientation', async () => {
    const out = await addWatermark(await blank(2, 1), {
      kind: 'text',
      text: 'VOID',
      size: 40,
      colour: 'black',
      opacity: 0.5,
      angle: 0,
      layout: 'centre',
    });
    const doc = await PDFDocument.load(out);
    expect(drawnText(doc)).toEqual(['VOID', 'VOID']);
    expect(doc.getPage(0)!.getRotation().angle).toBe(90);
    expect(doc.getPage(1)!.getRotation().angle).toBe(0);
  });

  it('embeds a picture and draws it at the size asked for', async () => {
    const out = await addWatermark(await blank(2), {
      kind: 'image',
      image: ONE_PIXEL,
      mime: 'image/png',
      scale: 0.5,
      opacity: 0.4,
      layout: 'centre',
    });
    const doc = await PDFDocument.load(out);
    expect(images(doc)).toEqual([{ width: 1, height: 1 }]);
    // one XObject drawn per page
    expect(pageStreams(doc).map((s) => (s.match(/ Do\b/g) ?? []).length)).toEqual([1, 1]);
    expect(alphas(doc).map((a) => Math.round(a * 100) / 100)).toContain(0.4);
  });
});
