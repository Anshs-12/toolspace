import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDocument, PDFRawStream, degrees } from 'pdf-lib';
import { inflateSync } from 'node:zlib';
import { addPageNumbers, clampFontSize, clampMargin, labelPosition, numberPlan, pageNumberText, toPageSpace, visibleSize } from './pdfPageNumbers';

/** A plain PDF to stamp: `pages` blank A4 pages, the first `turned` of them rotated. */
async function blank(pages = 3, turned = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([595, 842]);
    if (i < turned) page.setRotation(degrees(90));
  }
  return doc.save();
}

/** Each page's own content stream, decoded, so the drawn text can be read. */
function pageStreams(doc: PDFDocument): string[] {
  return doc.getPages().map((page) => {
    const contents = page.node.Contents();
    const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
    return refs
      .map((ref) => doc.context.lookup(ref))
      .map((stream) => {
        if (!(stream instanceof PDFRawStream)) return '';
        const raw = Buffer.from(stream.getContents());
        // pdf-lib writes content streams Flate-compressed
        try {
          return (raw[0] === 0x78 ? inflateSync(raw) : raw).toString('latin1');
        } catch {
          return raw.toString('latin1');
        }
      })
      .join('\n');
  });
}

/** pdf-lib writes drawn text as a hex string; this turns it back into words. */
function words(doc: PDFDocument): string {
  return pageStreams(doc)
    .join('\n')
    .replace(/<([0-9A-Fa-f]+)> Tj/g, (_m, hex: string) => `(${Buffer.from(hex, 'hex').toString('latin1')}) Tj`);
}

const base = { format: 'number' as const, position: 'bottom-center' as const, startAt: 1, fontSize: 11, margin: 28, font: 'Helvetica' as const };

describe('page numbers', () => {
  it('writes the three label styles', () => {
    expect(pageNumberText('number', 7, 20)).toBe('7');
    expect(pageNumberText('numberOf', 7, 20)).toBe('7 of 20');
    expect(pageNumberText('pageNumber', 7, 20)).toBe('Page 7');
  });

  it('keeps a typed size and margin inside what a page can carry', () => {
    expect(clampFontSize(2)).toBe(6);
    expect(clampFontSize(999)).toBe(48);
    expect(clampFontSize(Number.NaN)).toBe(11);
    expect(clampMargin(-5)).toBe(0);
    expect(clampMargin(999)).toBe(120);
  });

  it('numbers only the chosen pages, carrying on from the start number', () => {
    expect(numberPlan(5, { pages: '2-3', startAt: 10 })).toEqual([{ page: 2, number: 10 }, { page: 3, number: 11 }]);
    expect(numberPlan(3, { startAt: 1 })).toEqual([{ page: 1, number: 1 }, { page: 2, number: 2 }, { page: 3, number: 3 }]);
  });

  it('puts each preset where it says', () => {
    const page = { width: 600, height: 800 };
    expect(labelPosition('bottom-left', page, 20, 10, 30)).toEqual({ x: 30, y: 30 });
    expect(labelPosition('bottom-right', page, 20, 10, 30)).toEqual({ x: 550, y: 30 });
    expect(labelPosition('top-center', page, 20, 10, 30)).toEqual({ x: 290, y: 760 });
    expect(labelPosition('bottom-center', page, 20, 10, 30)).toEqual({ x: 290, y: 30 });
  });

  it('treats a page turned on its side as the size a reader sees', () => {
    expect(visibleSize({ width: 595, height: 842 }, 90)).toEqual({ width: 842, height: 595 });
    expect(visibleSize({ width: 595, height: 842 }, 180)).toEqual({ width: 595, height: 842 });
    expect(visibleSize({ width: 595, height: 842 }, -90)).toEqual({ width: 842, height: 595 });
  });

  it('maps a reader-frame point back onto a turned page', () => {
    const own = { width: 595, height: 842 };
    const shown = { width: 842, height: 595 };
    expect(toPageSpace({ x: 0, y: 0 }, shown, own, 0)).toEqual({ x: 0, y: 0 });
    expect(toPageSpace({ x: 0, y: 0 }, shown, own, 90)).toEqual({ x: 0, y: 842 });
    expect(toPageSpace({ x: 0, y: 0 }, shown, own, 180)).toEqual({ x: 595, y: 842 });
    expect(toPageSpace({ x: 0, y: 0 }, shown, own, 270)).toEqual({ x: 595, y: 0 });
  });

  it('stamps every page and leaves the page count alone', async () => {
    const out = await addPageNumbers(await blank(3), base);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
    const drawn = words(doc);
    expect(drawn).toContain('(1) Tj');
    expect(drawn).toContain('(2) Tj');
    expect(drawn).toContain('(3) Tj');
  });

  it('stamps only the listed pages, with the labels asked for', async () => {
    const out = await addPageNumbers(await blank(3), { ...base, pages: '2-3', startAt: 5, format: 'numberOf' });
    const drawn = words(await PDFDocument.load(out));
    expect(drawn).toContain('(5 of 3) Tj');
    expect(drawn).toContain('(6 of 3) Tj');
    expect(drawn).not.toContain('(4 of 3) Tj');
  });

  it('stamps a turned page too', async () => {
    const out = await addPageNumbers(await blank(2, 1), base);
    const back = await PDFDocument.load(out);
    const pages = pageStreams(back).map((stream) =>
      stream.replace(/<([0-9A-Fa-f]+)> Tj/g, (_m, hex: string) => `(${Buffer.from(hex, 'hex').toString('latin1')}) Tj`),
    );
    expect(pages[0]).toContain('(1) Tj');
    expect(pages[1]).toContain('(2) Tj');
    // The label on the turned page is drawn against the page's own rotation
    expect(pages[0]).toMatch(/0 1 -1 0|Tm/);
    expect(pages[0]).not.toBe(pages[1]);
  });
});
