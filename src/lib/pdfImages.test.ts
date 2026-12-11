import { describe, expect, it } from 'vitest';
import { PAGE_SIZES, buildImagePdf, deflate, pdfDate, pdfText, placeImage, readJpeg, rgbaToRgb, type PdfImage } from './pdfImages';

/** A JPEG header with a frame header, enough for the parser (the scan data is not needed). */
function jpegHeader(opts: { width: number; height: number; components?: number; sof?: number; exifOrientation?: number }): Uint8Array {
  const components = opts.components ?? 3;
  const bytes: number[] = [0xff, 0xd8];
  if (opts.exifOrientation) {
    const tiff: number[] = [
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, // II, 42, IFD at 8
      0x01, 0x00, // one entry
      0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, opts.exifOrientation, 0x00, // orientation
      0x00, 0x00, 0x00, 0x00, // no next IFD
    ];
    const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
    const len = payload.length + 2;
    bytes.push(0xff, 0xe1, len >> 8, len & 0xff, ...payload);
  }
  const sof = [8, (opts.height >> 8) & 0xff, opts.height & 0xff, (opts.width >> 8) & 0xff, opts.width & 0xff, components];
  for (let c = 1; c <= components; c++) sof.push(c, 0x11, 0);
  const len = sof.length + 2;
  bytes.push(0xff, opts.sof ?? 0xc0, len >> 8, len & 0xff, ...sof);
  return new Uint8Array(bytes);
}

const image = (n: number, width = 800, height = 600): PdfImage => ({
  data: new Uint8Array([0xff, 0xd8, n, 0xff, 0xd9]),
  width,
  height,
  components: 3,
});

describe('reading a JPEG header', () => {
  it('reads the size and the colour components', () => {
    expect(readJpeg(jpegHeader({ width: 4032, height: 3024 }))).toEqual({ width: 4032, height: 3024, components: 3, progressive: false, orientation: 1 });
    expect(readJpeg(jpegHeader({ width: 12, height: 34, components: 1 }))).toMatchObject({ width: 12, height: 34, components: 1 });
  });

  it('tells progressive frames apart from baseline ones', () => {
    expect(readJpeg(jpegHeader({ width: 10, height: 10, sof: 0xc2 }))?.progressive).toBe(true);
    expect(readJpeg(jpegHeader({ width: 10, height: 10, sof: 0xc1 }))?.progressive).toBe(false);
  });

  it('reads the EXIF rotation so a phone photo is not laid on its side', () => {
    expect(readJpeg(jpegHeader({ width: 10, height: 10, exifOrientation: 6 }))?.orientation).toBe(6);
    expect(readJpeg(jpegHeader({ width: 10, height: 10, exifOrientation: 1 }))?.orientation).toBe(1);
  });

  it('refuses anything that is not a JPEG', () => {
    expect(readJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(readJpeg(new Uint8Array([0xff, 0xd8]))).toBeNull();
    // A scan header with no frame header before it
    expect(readJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]))).toBeNull();
  });
});

describe('fitting an image on a page', () => {
  const a4 = PAGE_SIZES.a4;

  it('centres a landscape photo on a portrait A4 sheet, inside the margin', () => {
    const at = placeImage(1600, 900, { size: 'a4', orientation: 'auto', margin: 0 });
    // A landscape picture gets a landscape sheet
    expect(at.landscape).toBe(true);
    expect(at.pageWidth).toBe(a4.height);
    expect(at.pageHeight).toBe(a4.width);
    expect(at.width).toBeCloseTo(a4.height, 2);
    expect(at.height).toBeCloseTo((a4.height * 900) / 1600, 2);
    expect(at.x).toBeCloseTo(0, 2);
    expect(at.y).toBeCloseTo((a4.width - at.height) / 2, 2);
  });

  it('honours a forced orientation and a margin', () => {
    const at = placeImage(1600, 900, { size: 'a4', orientation: 'portrait', margin: 36 });
    expect(at.pageWidth).toBe(a4.width);
    expect(at.width).toBeCloseTo(a4.width - 72, 2);
    expect(at.x).toBeCloseTo(36, 2);
    expect(at.y).toBeCloseTo((a4.height - at.height) / 2, 2);
  });

  it('never scales an image up past the page', () => {
    const at = placeImage(20, 20, { size: 'letter', orientation: 'auto', margin: 0 });
    expect(at.width).toBeLessThanOrEqual(612);
    expect(at.height).toBeLessThanOrEqual(612);
  });

  it('cuts the page to the image at 96 dots per inch', () => {
    const at = placeImage(960, 480, { size: 'fit', orientation: 'auto', margin: 36 });
    expect(at.pageWidth).toBeCloseTo(720, 2);
    expect(at.pageHeight).toBeCloseTo(360, 2);
    expect(at.x).toBe(0);
    expect(at.width).toBeCloseTo(720, 2);
  });

  it('refuses a picture with no area', () => {
    expect(() => placeImage(0, 100, { size: 'a4', orientation: 'auto', margin: 0 })).toThrow();
  });
});

describe('the PDF it writes', () => {
  const opts = { size: 'a4' as const, orientation: 'auto' as const, margin: 0, now: new Date('2026-12-10T12:00:00Z') };
  const pdf = buildImagePdf([image(1), image(2, 600, 900)], opts);
  const text = new TextDecoder('latin1').decode(pdf);

  it('starts like a PDF and ends with the end-of-file marker', () => {
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    // The binary marker on the second line, so tools treat it as binary
    expect(pdf[9]).toBe(0x25);
    expect(pdf[10]).toBe(0xe2);
  });

  it('has one page object per image, all under one page tree', () => {
    expect(text.match(/\/Type \/Page\b/g)).toHaveLength(2);
    expect(text).toContain('/Type /Pages /Kids [4 0 R 7 0 R] /Count 2');
    expect(text).toContain('/Type /Catalog /Pages 3 0 R');
  });

  it('gives each page its own sheet and puts the picture on it', () => {
    // Portrait image, portrait sheet; landscape image, landscape sheet
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text).toContain('/MediaBox [0 0 841.89 595.28]');
    expect(text).toContain('/Im0 Do');
    expect(text.match(/\/Filter \/DCTDecode/g)).toHaveLength(2);
  });

  it('writes an xref table whose offsets land on the objects they name', () => {
    const start = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(start, start + 4)).toBe('xref');
    const table = text.slice(start).split('\n');
    expect(table[1]).toBe('0 10'); // 9 objects plus the free entry
    for (let n = 1; n <= 9; n++) {
      const offset = Number(table[2 + n]!.slice(0, 10));
      expect(text.slice(offset, offset + `${n} 0 obj`.length), `object ${n}`).toBe(`${n} 0 obj`);
      expect(table[2 + n]!.slice(10)).toBe(' 00000 n ');
    }
  });

  it('copies the image bytes in unchanged, with their real length', () => {
    const at = text.indexOf('/Filter /DCTDecode /Length 5');
    expect(at).toBeGreaterThan(-1);
    const stream = text.indexOf('stream\n', at) + 'stream\n'.length;
    expect([...pdf.slice(stream, stream + 5)]).toEqual([0xff, 0xd8, 1, 0xff, 0xd9]);
  });

  it('records the title and a fixed date', () => {
    const titled = new TextDecoder('latin1').decode(buildImagePdf([image(1)], { ...opts, title: 'Holiday photos' }));
    expect(titled).toContain('/Title (Holiday photos)');
    expect(text).toContain(`/CreationDate (${pdfDate(opts.now)})`);
    expect(pdfDate(opts.now)).toBe("D:20261210120000+00'00'");
    expect(text).toContain('/Producer (toolspace.tech)');
  });

  it('writes a non-ASCII title as UTF-16 so readers show it correctly', () => {
    const withTitle = new TextDecoder('latin1').decode(buildImagePdf([image(1)], { ...opts, title: 'Été 2026' }));
    expect(withTitle).toContain('/Title <feff00c9007400e900200032003000320036>');
    expect(pdfText('plain (title)')).toBe('(plain \\(title\\))');
  });

  it('refuses to build a PDF with no pages', () => {
    expect(() => buildImagePdf([], opts)).toThrow();
  });
});

describe('several pictures on one sheet', () => {
  const opts = { size: 'a4' as const, orientation: 'portrait' as const, margin: 0, now: new Date('2026-12-10T12:00:00Z') };

  it('writes one page holding the whole grid', () => {
    const text = new TextDecoder('latin1').decode(buildImagePdf([image(1), image(2), image(3), image(4)], { ...opts, grid: { columns: 2, rows: 2, fit: 'fit' } }));
    expect(text.match(/\/Type \/Page\b/g)).toHaveLength(1);
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text.match(/\/Im[0-3] Do/g)).toHaveLength(4);
    expect(text.match(/\/Filter \/DCTDecode/g)).toHaveLength(4);
  });

  it('flows the rest onto a second page', () => {
    const text = new TextDecoder('latin1').decode(buildImagePdf([image(1), image(2), image(3), image(4), image(5)], { ...opts, grid: { columns: 2, rows: 2, fit: 'fit' } }));
    expect(text.match(/\/Type \/Page\b/g)).toHaveLength(2);
    expect(text).toContain('/Count 2');
  });

  it('clips a picture that fills its cell, and only then', () => {
    const fitted = new TextDecoder('latin1').decode(buildImagePdf([image(1)], { ...opts, grid: { columns: 2, rows: 2, fit: 'fit' } }));
    expect(fitted).not.toContain(' re W n');
    const filled = new TextDecoder('latin1').decode(buildImagePdf([image(1)], { ...opts, grid: { columns: 2, rows: 2, fit: 'fill' } }));
    expect(filled).toContain(' re W n');
  });

  it('ignores the grid when the page is cut to the picture', () => {
    const text = new TextDecoder('latin1').decode(buildImagePdf([image(1), image(2)], { ...opts, size: 'fit', grid: { columns: 2, rows: 2, fit: 'fit' } }));
    expect(text.match(/\/Type \/Page\b/g)).toHaveLength(2);
  });
});

describe('pixels that are not a JPEG', () => {
  it('drops the alpha channel, leaving RGB in order', () => {
    expect([...rgbaToRgb(new Uint8Array([1, 2, 3, 255, 4, 5, 6, 128]))]).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('compresses pixels losslessly, in the format a PDF FlateDecode stream expects', async () => {
    const pixels = new Uint8Array(3000).map((_, i) => i % 251);
    const packed = await deflate(pixels);
    // A zlib stream: 0x78 first, and shorter than the pixels themselves
    expect(packed[0]).toBe(0x78);
    expect(packed.length).toBeLessThan(pixels.length);
    const back = new Uint8Array(await new Response(new Blob([packed as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    expect([...back]).toEqual([...pixels]);
  });

  it('names the filter it used for each picture', () => {
    const pdf = new TextDecoder('latin1').decode(
      buildImagePdf([{ data: new Uint8Array([1, 2, 3]), width: 10, height: 10, components: 3, filter: 'FlateDecode' }], {
        size: 'a4',
        orientation: 'auto',
        margin: 0,
        now: new Date('2026-12-10T12:00:00Z'),
      }),
    );
    expect(pdf).toContain('/Filter /FlateDecode /Length 3');
  });
});
