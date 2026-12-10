/**
 * Reading a PDF without a library: the version, the page tree, each page's
 * size, the document information dictionary and the XMP block. Compressed
 * object streams are unpacked with the browser's own DecompressionStream.
 */

export interface PdfPage {
  width: number;
  height: number;
  /** /Rotate, in degrees clockwise. */
  rotation: number;
}

export interface PdfPageSize {
  width: number;
  height: number;
  count: number;
}

export interface PdfMetadata {
  title: string | null;
  author: string | null;
  subject: string | null;
  keywords: string | null;
  creator: string | null;
  producer: string | null;
  created: string | null;
  modified: string | null;
}

export interface PdfInfo {
  version: string;
  pageCount: number;
  pages: PdfPage[];
  /** Each distinct page size, largest group first. */
  sizes: PdfPageSize[];
  encrypted: boolean;
  linearized: boolean;
  tagged: boolean;
  /** PDF/A part, when the file says it is one ("1", "2", "3"). */
  pdfa: string | null;
  xmp: boolean;
  /** True when the page tree had to be read out of compressed object streams. */
  objectStreams: boolean;
  fileSize: number;
  metadata: PdfMetadata;
}

interface RawObject {
  num: number;
  /** The dictionary part, up to `stream` or `endobj`. */
  body: string;
  stream?: Uint8Array;
}

const latin1 = (b: Uint8Array) => new TextDecoder('latin1').decode(b);

/** zlib-inflates a stream; null when it cannot be read (an unsupported filter, or corrupt data). */
async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  try {
    const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

/** Every `N 0 obj` in the file, with the bytes of its stream when it has one. */
function scanObjects(bytes: Uint8Array, text: string): Map<number, RawObject> {
  const objects = new Map<number, RawObject>();
  const marker = /(\d+)\s+(\d+)\s+obj\b/g;
  let match: RegExpExecArray | null;
  while ((match = marker.exec(text))) {
    const num = Number(match[1]);
    const from = marker.lastIndex;
    const endObj = text.indexOf('endobj', from);
    const streamAt = text.indexOf('stream', from);
    if (streamAt !== -1 && (endObj === -1 || streamAt < endObj)) {
      let start = streamAt + 'stream'.length;
      if (text[start] === '\r') start++;
      if (text[start] === '\n') start++;
      const endStream = text.indexOf('endstream', start);
      const stop = endStream === -1 ? text.length : endStream;
      const body = text.slice(from, streamAt);
      // /Length is the reliable end of the data; without it, drop the line break before `endstream`
      const declared = /\/Length\s+(\d+)/.exec(body);
      let length = declared ? Number(declared[1]) : stop - start;
      if (!declared) {
        if (bytes[start + length - 1] === 0x0a) length--;
        if (bytes[start + length - 1] === 0x0d) length--;
      }
      objects.set(num, { num, body, stream: bytes.subarray(start, Math.min(start + length, bytes.length)) });
      marker.lastIndex = endStream === -1 ? text.length : endStream + 'endstream'.length;
    } else {
      const stop = endObj === -1 ? Math.min(text.length, from + 8000) : endObj;
      objects.set(num, { num, body: text.slice(from, stop) });
      marker.lastIndex = endObj === -1 ? text.length : endObj + 'endobj'.length;
    }
  }
  return objects;
}

/** Unpacks objects held in /Type /ObjStm streams, so a compressed page tree is still readable. */
async function readObjectStreams(objects: Map<number, RawObject>): Promise<boolean> {
  let found = false;
  for (const object of [...objects.values()]) {
    if (!object.stream || !/\/Type\s*\/ObjStm/.test(object.body)) continue;
    if (/\/Filter/.test(object.body) && !/\/Filter\s*\/FlateDecode/.test(object.body)) continue;
    const first = Number(/\/First\s+(\d+)/.exec(object.body)?.[1] ?? NaN);
    const count = Number(/\/N\s+(\d+)/.exec(object.body)?.[1] ?? NaN);
    if (!Number.isFinite(first) || !Number.isFinite(count)) continue;
    const data = await inflate(object.stream);
    if (!data) continue;
    const text = latin1(data);
    const header = text
      .slice(0, first)
      .trim()
      .split(/\s+/)
      .map(Number);
    for (let i = 0; i < count; i++) {
      const num = header[i * 2];
      const offset = header[i * 2 + 1];
      if (num == null || offset == null || !Number.isFinite(num) || !Number.isFinite(offset)) break;
      const next = i + 1 < count ? header[(i + 1) * 2 + 1] : text.length - first;
      if (!objects.has(num)) objects.set(num, { num, body: text.slice(first + offset, first + (next ?? text.length - first)) });
      found = true;
    }
  }
  return found;
}

/** A reference under `/Key`, as an object number. */
function ref(body: string, key: string): number | null {
  const match = new RegExp(`/${key}\\s+(\\d+)\\s+\\d+\\s+R`).exec(body);
  return match ? Number(match[1]) : null;
}

/** The references inside `/Key [ ... ]`. */
function refs(body: string, key: string): number[] {
  const match = new RegExp(`/${key}\\s*\\[([^\\]]*)\\]`).exec(body);
  if (!match) return [];
  return [...match[1]!.matchAll(/(\d+)\s+\d+\s+R/g)].map((m) => Number(m[1]));
}

function number(body: string, key: string): number | null {
  const match = new RegExp(`/${key}\\s+(-?[\\d.]+)`).exec(body);
  return match ? Number(match[1]) : null;
}

/** `/MediaBox` as width and height, following a reference if it is one. */
function box(body: string, objects: Map<number, RawObject>): { width: number; height: number } | null {
  let source = body;
  const direct = /\/MediaBox\s*\[([^\]]*)\]/.exec(body);
  if (direct) source = direct[1]!;
  else {
    const refNum = ref(body, 'MediaBox');
    if (refNum == null) return null;
    const target = objects.get(refNum);
    if (!target) return null;
    const inner = /\[([^\]]*)\]/.exec(target.body);
    if (!inner) return null;
    source = inner[1]!;
  }
  const values = source
    .trim()
    .split(/\s+/)
    .map(Number);
  if (values.length < 4 || values.some((v) => !Number.isFinite(v))) return null;
  const [llx, lly, urx, ury] = values as [number, number, number, number];
  return { width: Math.abs(urx - llx), height: Math.abs(ury - lly) };
}

/** Decodes a PDF text string: literal, hex, UTF-16 with a byte order mark, or PDFDocEncoding. */
export function pdfString(raw: string): string {
  let bytes: Uint8Array;
  if (raw.startsWith('<')) {
    const hex = raw.slice(1, -1).replace(/\s+/g, '');
    bytes = new Uint8Array(Math.floor(hex.length / 2));
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  } else {
    const body = raw.slice(1, -1);
    const out: number[] = [];
    for (let i = 0; i < body.length; i++) {
      const ch = body[i]!;
      if (ch !== '\\') {
        out.push(ch.charCodeAt(0));
        continue;
      }
      const next = body[++i] ?? '';
      const escapes: Record<string, number> = { n: 10, r: 13, t: 9, b: 8, f: 12, '(': 40, ')': 41, '\\': 92 };
      if (next in escapes) out.push(escapes[next]!);
      else if (/[0-7]/.test(next)) {
        let octal = next;
        while (octal.length < 3 && /[0-7]/.test(body[i + 1] ?? '')) octal += body[++i];
        out.push(parseInt(octal, 8));
      } else if (next === '\n') continue;
      else if (next !== '\r') out.push(next.charCodeAt(0));
    }
    bytes = new Uint8Array(out);
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    let s = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) s += String.fromCharCode((bytes[i]! << 8) | bytes[i + 1]!);
    return s;
  }
  return latin1(bytes);
}

/** The value of `/Key` in a dictionary, decoded, or null. */
function stringValue(body: string, key: string): string | null {
  const match = new RegExp(`/${key}\\s*(\\((?:[^()\\\\]|\\\\.)*\\)|<[0-9A-Fa-f\\s]*>)`).exec(body);
  if (!match) return null;
  const value = pdfString(match[1]!).trim();
  return value ? value : null;
}

/**
 * Reads what a PDF says about itself. Throws when the bytes are not a PDF at
 * all; everything else it cannot make sense of is reported as missing rather
 * than guessed.
 */
export async function readPdfInfo(bytes: Uint8Array): Promise<PdfInfo> {
  const head = latin1(bytes.subarray(0, 1024));
  const header = /%PDF-(\d+\.\d+)/.exec(head);
  if (!header) throw new Error('This file does not start like a PDF');
  const text = latin1(bytes);
  const objects = scanObjects(bytes, text);
  const objectStreams = await readObjectStreams(objects);

  const encrypted = /\/Encrypt\s+\d+\s+\d+\s+R/.test(text);
  const linearized = [...objects.values()].some((o) => /\/Linearized\s+[\d.]/.test(o.body));

  const catalog = [...objects.values()].find((o) => /\/Type\s*\/Catalog\b/.test(o.body));
  const root = catalog ? ref(catalog.body, 'Pages') : null;

  const pages: PdfPage[] = [];
  const seen = new Set<number>();
  const walk = (num: number, inherited: { box: { width: number; height: number } | null; rotation: number }) => {
    if (seen.has(num)) return;
    seen.add(num);
    const object = objects.get(num);
    if (!object) return;
    const own = box(object.body, objects);
    const size = own ?? inherited.box;
    const rotation = number(object.body, 'Rotate') ?? inherited.rotation;
    if (/\/Type\s*\/Pages\b/.test(object.body)) {
      for (const kid of refs(object.body, 'Kids')) walk(kid, { box: size, rotation });
    } else if (size) {
      const unit = number(object.body, 'UserUnit') ?? 1;
      pages.push({ width: size.width * unit, height: size.height * unit, rotation });
    }
  };
  if (root != null) walk(root, { box: null, rotation: 0 });
  if (!pages.length) {
    // No usable page tree: fall back to every page object in the file
    for (const object of objects.values()) {
      if (!/\/Type\s*\/Page\b/.test(object.body)) continue;
      const size = box(object.body, objects);
      if (size) pages.push({ width: size.width, height: size.height, rotation: number(object.body, 'Rotate') ?? 0 });
    }
  }

  const groups = new Map<string, PdfPageSize>();
  for (const page of pages) {
    const key = `${Math.round(page.width * 10) / 10}x${Math.round(page.height * 10) / 10}`;
    const existing = groups.get(key);
    if (existing) existing.count++;
    else groups.set(key, { width: page.width, height: page.height, count: 1 });
  }
  const sizes = [...groups.values()].sort((a, b) => b.count - a.count || b.width * b.height - a.width * a.height);

  const infoRefs = [...text.matchAll(/\/Info\s+(\d+)\s+\d+\s+R/g)].map((m) => Number(m[1]));
  const info = infoRefs.length ? objects.get(infoRefs[infoRefs.length - 1]!) : undefined;
  const metadata: PdfMetadata = {
    title: info ? stringValue(info.body, 'Title') : null,
    author: info ? stringValue(info.body, 'Author') : null,
    subject: info ? stringValue(info.body, 'Subject') : null,
    keywords: info ? stringValue(info.body, 'Keywords') : null,
    creator: info ? stringValue(info.body, 'Creator') : null,
    producer: info ? stringValue(info.body, 'Producer') : null,
    created: info ? stringValue(info.body, 'CreationDate') : null,
    modified: info ? stringValue(info.body, 'ModDate') : null,
  };

  const xmp = /<x:xmpmeta|<rdf:RDF/.test(text);
  const pdfa = /pdfaid:part(?:>|=")\s*"?\s*(\d+)/.exec(text)?.[1] ?? null;

  return {
    version: header[1]!,
    pageCount: pages.length,
    pages,
    sizes,
    encrypted,
    linearized,
    tagged: /\/Marked\s+true/.test(catalog?.body ?? ''),
    pdfa,
    xmp,
    objectStreams,
    fileSize: bytes.length,
    metadata,
  };
}

/** Points and millimetres, for showing a page size the way people think of it. */
export const pointsToMm = (pt: number) => (pt * 25.4) / 72;
export const pointsToIn = (pt: number) => pt / 72;

/** A size like "A4" when it matches a known sheet, landscape or portrait. */
export function sheetName(width: number, height: number): string | null {
  const near = (a: number, b: number) => Math.abs(a - b) < 2;
  const portrait = width <= height;
  const w = portrait ? width : height;
  const h = portrait ? height : width;
  if (near(w, 595.28) && near(h, 841.89)) return 'A4';
  if (near(w, 612) && near(h, 792)) return 'Letter';
  if (near(w, 612) && near(h, 1008)) return 'Legal';
  if (near(w, 419.53) && near(h, 595.28)) return 'A5';
  if (near(w, 841.89) && near(h, 1190.55)) return 'A3';
  return null;
}
