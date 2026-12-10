/**
 * Image to PDF: the few PDF bytes an image page needs, and the JPEG details
 * that go with them. Nothing here needs a library: a baseline JPEG is copied
 * into the file unchanged, and everything else is re-encoded before it gets here.
 */

import { planGrid, type GridFit } from './pdfGrid';

/** Page sizes in PDF points (1/72 inch): ISO A4 and the two US sheets. */
export const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
  legal: { width: 612, height: 1008 },
} as const;

export type PageSizeName = keyof typeof PAGE_SIZES;
/** A fixed sheet, or a page cut to the image. */
export type PageChoice = PageSizeName | 'fit';
export type Orientation = 'auto' | 'portrait' | 'landscape';

/** Points per inch for a page cut to the image: 96 is the usual screen density, so 960px becomes 10in. */
export const FIT_DPI = 96;

/** Space around the image, in points: none, 0.25in, 0.5in. */
export const MARGINS = { none: 0, small: 18, large: 36 } as const;
export type MarginName = keyof typeof MARGINS;

/** What a JPEG header says about the picture. */
export interface JpegInfo {
  width: number;
  height: number;
  /** 1 for greyscale, 3 for YCbCr/RGB, 4 for CMYK or YCCK. */
  components: number;
  /** SOF2 and friends: legal in a PDF 2.0 file, unreadable in some older viewers. */
  progressive: boolean;
  /** EXIF orientation, 1 when the tag is missing or the picture is upright. */
  orientation: number;
}

/** True when the bytes start like a JPEG. */
export function isJpeg(b: Uint8Array): boolean {
  return b.length > 3 && b[0] === 0xff && b[1] === 0xd8;
}

/**
 * Reads the frame header of a JPEG: its size, its colour components, whether it
 * is progressive, and the EXIF rotation. Returns null when the bytes are not a
 * JPEG this can read.
 */
export function readJpeg(b: Uint8Array): JpegInfo | null {
  if (!isJpeg(b)) return null;
  let orientation = 1;
  let i = 2;
  while (i + 3 < b.length) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = b[i + 1]!;
    // Markers with no payload
    if (marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    // Start of scan or end of image: the frame header, if there was one, is behind us
    if (marker === 0xda || marker === 0xd9) return null;
    const length = (b[i + 2]! << 8) | b[i + 3]!;
    if (length < 2 || i + 2 + length > b.length) return null;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      if (length < 8) return null;
      return {
        height: (b[i + 5]! << 8) | b[i + 6]!,
        width: (b[i + 7]! << 8) | b[i + 8]!,
        components: b[i + 9]!,
        progressive: marker === 0xc2 || marker === 0xc6 || marker === 0xca || marker === 0xce,
        orientation,
      };
    }
    if (marker === 0xe1) {
      const start = i + 4;
      const end = i + 2 + length;
      const exif = readExifOrientation(b, start, end);
      if (exif != null) orientation = exif;
    }
    i += 2 + length;
  }
  return null;
}

/** The orientation tag (0x0112) from an APP1 "Exif" segment, or null. */
function readExifOrientation(b: Uint8Array, start: number, end: number): number | null {
  if (end - start < 14) return null;
  if (!(b[start] === 0x45 && b[start + 1] === 0x78 && b[start + 2] === 0x69 && b[start + 3] === 0x66)) return null;
  if (b[start + 4] !== 0 || b[start + 5] !== 0) return null;
  const tiff = start + 6;
  const little = b[tiff] === 0x49 && b[tiff + 1] === 0x49;
  const big = b[tiff] === 0x4d && b[tiff + 1] === 0x4d;
  if (!little && !big) return null;
  const u16 = (at: number) => (little ? b[at]! | (b[at + 1]! << 8) : (b[at]! << 8) | b[at + 1]!);
  const u32 = (at: number) => (little ? (b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16) | (b[at + 3]! << 24)) >>> 0 : ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0);
  if (u16(tiff + 2) !== 42) return null;
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return null;
  const entries = u16(ifd);
  for (let n = 0; n < entries; n++) {
    const entry = ifd + 2 + n * 12;
    if (entry + 12 > end) return null;
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

/** Where one image sits on its page, all in PDF points. */
export interface Placement {
  pageWidth: number;
  pageHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  landscape: boolean;
}

/**
 * Fits an image on a page: a fixed sheet gets the image centred and scaled to
 * fit inside the margins, and 'fit' cuts the page to the image at FIT_DPI.
 */
export function placeImage(imgW: number, imgH: number, opts: { size: PageChoice; orientation: Orientation; margin: number }): Placement {
  if (imgW <= 0 || imgH <= 0) throw new Error('An image needs a width and a height above zero');
  if (opts.size === 'fit') {
    const width = (imgW * 72) / FIT_DPI;
    const height = (imgH * 72) / FIT_DPI;
    return { pageWidth: width, pageHeight: height, x: 0, y: 0, width, height, landscape: width > height };
  }
  const sheet = PAGE_SIZES[opts.size];
  const landscape = opts.orientation === 'auto' ? imgW > imgH : opts.orientation === 'landscape';
  const pageWidth = landscape ? sheet.height : sheet.width;
  const pageHeight = landscape ? sheet.width : sheet.height;
  const margin = Math.max(0, opts.margin);
  const room = { width: Math.max(1, pageWidth - margin * 2), height: Math.max(1, pageHeight - margin * 2) };
  const scale = Math.min(room.width / imgW, room.height / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return { pageWidth, pageHeight, x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height, landscape };
}

/** One page's picture, already encoded the way it will sit in the file. */
export interface PdfImage {
  data: Uint8Array;
  width: number;
  height: number;
  /** 1 or 3: greyscale or RGB. */
  components: number;
  /** JPEG bytes go in as they are; anything else arrives as losslessly compressed pixels. */
  filter?: 'DCTDecode' | 'FlateDecode';
}

/** Drops the alpha channel from RGBA pixels, for an image that is already flattened onto white. */
export function rgbaToRgb(rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const out = new Uint8Array((rgba.length / 4) * 3);
  for (let i = 0, o = 0; i < rgba.length; i += 4) {
    out[o++] = rgba[i]!;
    out[o++] = rgba[i + 1]!;
    out[o++] = rgba[i + 2]!;
  }
  return out;
}

/** zlib-compresses bytes for a /FlateDecode stream. */
export async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export interface PdfOptions {
  size: PageChoice;
  orientation: Orientation;
  margin: number;
  /** Document title, shown by readers in their title bar and in the file's properties. */
  title?: string;
  /** For /CreationDate; a fixed date makes the output reproducible. */
  now?: Date;
  /** Several pictures per sheet, in a grid. Ignored when the page is cut to the picture. */
  grid?: { columns: number; rows: number; fit: GridFit };
}

const ENCODER = new TextEncoder();
const two = (n: number) => String(Math.round(n * 100) / 100);
const ten = (n: number) => String(n).padStart(10, '0');

/** A PDF text string: ASCII as a literal string, anything else as UTF-16BE hex. */
export function pdfText(s: string): string {
  if (/^[\x20-\x7e]*$/.test(s)) return `(${s.replace(/[\\()]/g, (c) => `\\${c}`)})`;
  const units: number[] = [];
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (code > 0xffff) {
      const c = code - 0x10000;
      units.push(0xd800 + (c >> 10), 0xdc00 + (c & 0x3ff));
    } else units.push(code);
  }
  return `<feff${units.map((u) => u.toString(16).padStart(4, '0')).join('')}>`;
}

/** A PDF date, in the format the specification asks for. */
export function pdfDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}+00'00'`;
}

/** One picture on a page: where it goes, and the cell it is clipped to when it overflows. */
interface PlacedImage {
  img: PdfImage;
  x: number;
  y: number;
  width: number;
  height: number;
  clip?: { x: number; y: number; width: number; height: number };
}

interface PlannedPage {
  width: number;
  height: number;
  items: PlacedImage[];
}

/**
 * Works out the pages: one page per picture by default, or a grid of pictures
 * per sheet when `grid` is set, flowing onto further pages as needed. A page
 * cut to the picture cannot hold a grid, so the grid is ignored there.
 */
function planPages(images: PdfImage[], opts: PdfOptions): PlannedPage[] {
  const grid = opts.grid;
  if (grid && opts.size !== 'fit') {
    const perPage = grid.columns * grid.rows;
    // 'auto' has no picture to follow in a grid, so it means portrait
    return planGrid(images, {
      columns: grid.columns,
      rows: grid.rows,
      fit: grid.fit,
      size: opts.size,
      orientation: opts.orientation,
      margin: opts.margin,
    }).map((page, p) => ({
      width: page.width,
      height: page.height,
      items: page.slots.map((slot, i) => ({
        img: images[p * perPage + i]!,
        x: slot.image.x,
        y: slot.image.y,
        width: slot.image.width,
        height: slot.image.height,
        clip: slot.clip ? slot.cell : undefined,
      })),
    }));
  }
  return images.map((img) => {
    const at = placeImage(img.width, img.height, opts);
    return { width: at.pageWidth, height: at.pageHeight, items: [{ img, x: at.x, y: at.y, width: at.width, height: at.height }] };
  });
}

/**
 * Builds a PDF from the pictures. Structure objects come first (catalog, info,
 * page tree), then for each page its page object, its content stream and the
 * image objects the page draws.
 */
export function buildImagePdf(images: PdfImage[], opts: PdfOptions): Uint8Array {
  if (!images.length) throw new Error('There is nothing to put in the PDF');
  const pages = planPages(images, opts);
  const parts: Uint8Array[] = [];
  let length = 0;
  const push = (b: Uint8Array) => {
    parts.push(b);
    length += b.length;
  };
  const text = (s: string) => push(ENCODER.encode(s));
  const offsets: number[] = [];
  const object = (num: number) => {
    offsets[num] = length;
    text(`${num} 0 obj\n`);
  };

  // Number the objects: 1 catalog, 2 info, 3 page tree, then page, content and
  // one object per picture on that page, in that order.
  let next = 4;
  const numbered = pages.map((page) => {
    const pageNum = next++;
    const contentNum = next++;
    const imageNums = page.items.map(() => next++);
    return { page, pageNum, contentNum, imageNums };
  });
  const total = next - 1;

  text('%PDF-1.4\n');
  // The four bytes over 127 that tell tools this file is binary
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  object(1);
  text('<< /Type /Catalog /Pages 3 0 R >>\nendobj\n');

  object(2);
  const info = [`/Producer ${pdfText('toolspace.tech')}`, `/Creator ${pdfText('toolspace.tech image to PDF')}`, `/CreationDate (${pdfDate(opts.now ?? new Date())})`];
  if (opts.title?.trim()) info.unshift(`/Title ${pdfText(opts.title.trim())}`);
  text(`<< ${info.join(' ')} >>\nendobj\n`);

  object(3);
  const kids = numbered.map((n) => `${n.pageNum} 0 R`).join(' ');
  text(`<< /Type /Pages /Kids [${kids}] /Count ${numbered.length} >>\nendobj\n`);

  numbered.forEach(({ page, pageNum, contentNum, imageNums }) => {
    object(pageNum);
    const xobjects = imageNums.map((num, i) => `/Im${i} ${num} 0 R`).join(' ');
    text(
      `<< /Type /Page /Parent 3 0 R /MediaBox [0 0 ${two(page.width)} ${two(page.height)}] ` +
        `/Resources << /XObject << ${xobjects} >> >> /Contents ${contentNum} 0 R >>\nendobj\n`,
    );

    // Each picture is drawn in its own graphics state, clipped to its cell when
    // it is larger than the cell.
    const content = page.items
      .map((item, i) => {
        const clip = item.clip ? `${two(item.clip.x)} ${two(item.clip.y)} ${two(item.clip.width)} ${two(item.clip.height)} re W n\n` : '';
        return `q\n${clip}${two(item.width)} 0 0 ${two(item.height)} ${two(item.x)} ${two(item.y)} cm\n/Im${i} Do\nQ\n`;
      })
      .join('');
    object(contentNum);
    text(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

    page.items.forEach((item, i) => {
      object(imageNums[i]!);
      const space = item.img.components === 1 ? '/DeviceGray' : '/DeviceRGB';
      text(
        `<< /Type /XObject /Subtype /Image /Width ${item.img.width} /Height ${item.img.height} /ColorSpace ${space} ` +
          `/BitsPerComponent 8 /Filter /${item.img.filter ?? 'DCTDecode'} /Length ${item.img.data.length} >>\nstream\n`,
      );
      push(item.img.data);
      text('\nendstream\nendobj\n');
    });
  });

  const xref = length;
  const rows = ['0000000000 65535 f '];
  for (let n = 1; n <= total; n++) rows.push(`${ten(offsets[n] ?? 0)} 00000 n `);
  text(`xref\n0 ${total + 1}\n${rows.join('\n')}\n`);
  text(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 2 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
