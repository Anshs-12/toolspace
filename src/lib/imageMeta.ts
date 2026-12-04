/** Read and remove metadata from JPEG and PNG files without re-encoding the picture. */

export type Kind = 'jpeg' | 'png';

export function detectKind(b: Uint8Array): Kind | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
  return null;
}

/* ---------- TIFF (Exif) reading ---------- */

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

interface Entry {
  tag: number;
  type: number;
  count: number;
  /** Absolute position of the value bytes. */
  at: number;
}

class Tiff {
  private le: boolean;
  private v: DataView;
  constructor(private b: Uint8Array, private base: number) {
    this.v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    this.le = b[base] === 0x49;
  }
  static ok(b: Uint8Array, base: number): boolean {
    if (base + 8 > b.length) return false;
    const m = (b[base] === 0x49 && b[base + 1] === 0x49) || (b[base] === 0x4d && b[base + 1] === 0x4d);
    if (!m) return false;
    const t = new Tiff(b, base);
    return t.u16(base + 2) === 42;
  }
  u16(p: number) {
    return this.v.getUint16(p, this.le);
  }
  u32(p: number) {
    return this.v.getUint32(p, this.le);
  }
  firstIfd() {
    return this.base + this.u32(this.base + 4);
  }
  ifd(pos: number): Entry[] {
    if (pos < this.base || pos + 2 > this.b.length) return [];
    const n = this.u16(pos);
    const out: Entry[] = [];
    for (let i = 0; i < n; i++) {
      const e = pos + 2 + i * 12;
      if (e + 12 > this.b.length) break;
      const type = this.u16(e + 2);
      const count = this.u32(e + 4);
      const size = (TYPE_SIZE[type] ?? 1) * count;
      const at = size <= 4 ? e + 8 : this.base + this.u32(e + 8);
      if (at + size > this.b.length || size > 1 << 20) continue;
      out.push({ tag: this.u16(e), type, count, at });
    }
    return out;
  }
  ascii(e: Entry): string {
    let s = '';
    for (let i = 0; i < e.count; i++) {
      const c = this.b[e.at + i];
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s.trim();
  }
  short(e: Entry): number {
    return this.u16(e.at);
  }
  long(e: Entry): number {
    return e.type === 3 ? this.u16(e.at) : this.u32(e.at);
  }
  rationals(e: Entry): number[] {
    const out: number[] = [];
    for (let i = 0; i < e.count; i++) {
      const d = this.u32(e.at + i * 8 + 4);
      out.push(d ? this.u32(e.at + i * 8) / d : 0);
    }
    return out;
  }
}

export interface Field {
  label: string;
  value: string;
}
export interface Info {
  kind: Kind;
  fields: Field[];
  /** Orientation tag, 1 to 8, or null when there is none. */
  orientation: number | null;
  gps: { lat: number; lon: number } | null;
  hasExif: boolean;
  hasXmp: boolean;
  /** Other metadata that will be removed, by name. */
  other: string[];
}

function readExif(b: Uint8Array, base: number, into: Info) {
  if (!Tiff.ok(b, base)) return;
  const t = new Tiff(b, base);
  const ifd0 = t.ifd(t.firstIfd());
  const f = (tag: number) => ifd0.find((e) => e.tag === tag);
  const make = f(0x010f);
  const model = f(0x0110);
  const soft = f(0x0131);
  const dt = f(0x0132);
  const art = f(0x013b);
  const copy = f(0x8298);
  const ori = f(0x0112);
  if (make) into.fields.push({ label: 'Camera make', value: t.ascii(make) });
  if (model) into.fields.push({ label: 'Camera model', value: t.ascii(model) });
  if (soft) into.fields.push({ label: 'Software', value: t.ascii(soft) });
  if (art && t.ascii(art)) into.fields.push({ label: 'Artist', value: t.ascii(art) });
  if (copy && t.ascii(copy)) into.fields.push({ label: 'Copyright', value: t.ascii(copy) });
  if (dt) into.fields.push({ label: 'Date', value: t.ascii(dt) });
  if (ori) {
    const o = t.short(ori);
    if (o >= 1 && o <= 8) into.orientation = o;
  }
  const exifPtr = f(0x8769);
  if (exifPtr) {
    const sub = t.ifd(base + t.long(exifPtr));
    const orig = sub.find((e) => e.tag === 0x9003);
    if (orig) into.fields.push({ label: 'Date taken', value: t.ascii(orig) });
    const serial = sub.find((e) => e.tag === 0xa431 || e.tag === 0xa435);
    if (serial && t.ascii(serial)) into.fields.push({ label: 'Serial number', value: t.ascii(serial) });
  }
  const gpsPtr = f(0x8825);
  if (gpsPtr) {
    const g = t.ifd(base + t.long(gpsPtr));
    const get = (tag: number) => g.find((e) => e.tag === tag);
    const latRef = get(1);
    const lat = get(2);
    const lonRef = get(3);
    const lon = get(4);
    if (lat && lon && lat.count === 3 && lon.count === 3) {
      const dms = (e: Entry) => {
        const [d, m, s] = t.rationals(e);
        return d + m / 60 + s / 3600;
      };
      let la = dms(lat);
      let lo = dms(lon);
      if (latRef && t.ascii(latRef).toUpperCase() === 'S') la = -la;
      if (lonRef && t.ascii(lonRef).toUpperCase() === 'W') lo = -lo;
      into.gps = { lat: la, lon: lo };
      into.fields.push({ label: 'GPS location', value: `${la.toFixed(5)}, ${lo.toFixed(5)}` });
    } else {
      into.fields.push({ label: 'GPS', value: 'a GPS block is present' });
    }
  }
}

/* ---------- JPEG ---------- */

const EXIF_HEAD = [0x45, 0x78, 0x69, 0x66, 0, 0];
const startsWith = (b: Uint8Array, at: number, head: number[]) => head.every((x, i) => b[at + i] === x);

interface Seg {
  marker: number;
  start: number;
  end: number; // exclusive
}

/** The segments before the image data, then where the image data starts. */
function jpegSegments(b: Uint8Array): { segs: Seg[]; scan: number } | null {
  const segs: Seg[] = [];
  let p = 2;
  while (p + 1 < b.length) {
    if (b[p] !== 0xff) return null;
    while (b[p + 1] === 0xff) p++;
    const marker = b[p + 1];
    if (marker === 0xda) return { segs, scan: p };
    if (marker === 0xd9) return { segs, scan: p };
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      segs.push({ marker, start: p, end: p + 2 });
      p += 2;
      continue;
    }
    if (p + 4 > b.length) return null;
    const len = (b[p + 2] << 8) | b[p + 3];
    if (len < 2 || p + 2 + len > b.length) return null;
    segs.push({ marker, start: p, end: p + 2 + len });
    p += 2 + len;
  }
  return null;
}

const isRemovableJpeg = (s: Seg) => s.marker === 0xe1 || s.marker === 0xed || s.marker === 0xfe;

function jpegInfo(b: Uint8Array): Info | null {
  const parsed = jpegSegments(b);
  if (!parsed) return null;
  const info: Info = { kind: 'jpeg', fields: [], orientation: null, gps: null, hasExif: false, hasXmp: false, other: [] };
  for (const s of parsed.segs) {
    if (s.marker === 0xe1) {
      if (startsWith(b, s.start + 4, EXIF_HEAD)) {
        info.hasExif = true;
        readExif(b, s.start + 10, info);
      } else if (startsWith(b, s.start + 4, Array.from('http://ns.adobe.com/').map((c) => c.charCodeAt(0)))) {
        info.hasXmp = true;
      } else {
        info.other.push('another APP1 block');
      }
    } else if (s.marker === 0xed) info.other.push('Photoshop or IPTC block (APP13)');
    else if (s.marker === 0xfe) info.other.push('comment');
  }
  return info;
}

/** A minimal Exif block holding only the orientation tag. */
export function orientationExif(o: number): Uint8Array {
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0];
  return Uint8Array.from(body);
}

function jpegStrip(b: Uint8Array, keepOrientation: boolean): StripResult {
  const parsed = jpegSegments(b);
  if (!parsed) return { error: 'This JPEG could not be read. It may be damaged.' };
  const info = jpegInfo(b)!;
  const keep: Uint8Array[] = [b.subarray(0, 2)];
  const removed: string[] = [];
  let removedBytes = 0;
  let inserted = false;
  const orient = keepOrientation && info.orientation && info.orientation !== 1 ? info.orientation : null;
  for (const s of parsed.segs) {
    if (isRemovableJpeg(s)) {
      removedBytes += s.end - s.start;
      if (!inserted && orient && s.marker === 0xe1 && startsWith(b, s.start + 4, EXIF_HEAD)) {
        const ex = orientationExif(orient);
        const seg = new Uint8Array(4 + ex.length);
        seg[0] = 0xff;
        seg[1] = 0xe1;
        seg[2] = (ex.length + 2) >> 8;
        seg[3] = (ex.length + 2) & 0xff;
        seg.set(ex, 4);
        keep.push(seg);
        removedBytes -= seg.length;
        inserted = true;
      }
    } else keep.push(b.subarray(s.start, s.end));
  }
  keep.push(b.subarray(parsed.scan));
  if (info.hasExif) removed.push('Exif');
  if (info.hasXmp) removed.push('XMP');
  removed.push(...info.other);
  return { bytes: concat(keep), removedBytes, removed, keptOrientation: inserted ? orient : null };
}

/* ---------- PNG ---------- */

const PNG_REMOVE = ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'];

interface Chunk {
  type: string;
  start: number;
  end: number;
}

function pngChunks(b: Uint8Array): Chunk[] | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out: Chunk[] = [];
  let p = 8;
  while (p + 12 <= b.length) {
    const len = v.getUint32(p);
    const type = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    const end = p + 12 + len;
    if (end > b.length) return null;
    out.push({ type, start: p, end });
    p = end;
    if (type === 'IEND') return out;
  }
  return null;
}

let crcTable: Uint32Array | null = null;
export function crc32(data: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngInfo(b: Uint8Array): Info | null {
  const chunks = pngChunks(b);
  if (!chunks) return null;
  const info: Info = { kind: 'png', fields: [], orientation: null, gps: null, hasExif: false, hasXmp: false, other: [] };
  for (const c of chunks) {
    if (c.type === 'eXIf') {
      info.hasExif = true;
      readExif(b, c.start + 8, info);
    } else if (c.type === 'tEXt' || c.type === 'zTXt' || c.type === 'iTXt') {
      let k = '';
      for (let i = c.start + 8; i < c.end - 4 && b[i] !== 0 && k.length < 40; i++) k += String.fromCharCode(b[i]);
      if (k === 'XML:com.adobe.xmp') info.hasXmp = true;
      else info.other.push(`text note "${k}"`);
    } else if (c.type === 'tIME') info.other.push('last-modified time');
  }
  return info;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function pngStrip(b: Uint8Array, keepOrientation: boolean): StripResult {
  const chunks = pngChunks(b);
  if (!chunks) return { error: 'This PNG could not be read. It may be damaged.' };
  const info = pngInfo(b)!;
  const keep: Uint8Array[] = [b.subarray(0, 8)];
  let removedBytes = 0;
  const orient = keepOrientation && info.orientation && info.orientation !== 1 ? info.orientation : null;
  let kept: number | null = null;
  for (const c of chunks) {
    if (PNG_REMOVE.includes(c.type)) {
      removedBytes += c.end - c.start;
      continue;
    }
    keep.push(b.subarray(c.start, c.end));
    if (c.type === 'IHDR' && orient) {
      const ex = orientationExif(orient).subarray(6);
      const chunk = pngChunk('eXIf', ex);
      keep.push(chunk);
      removedBytes -= chunk.length;
      kept = orient;
    }
  }
  const removed: string[] = [];
  if (info.hasExif) removed.push('Exif');
  if (info.hasXmp) removed.push('XMP');
  removed.push(...info.other);
  return { bytes: concat(keep), removedBytes, removed, keptOrientation: kept };
}

/* ---------- shared ---------- */

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function inspect(b: Uint8Array): Info | { error: string } {
  const k = detectKind(b);
  if (!k) return { error: 'Only JPEG and PNG files are supported.' };
  const info = k === 'jpeg' ? jpegInfo(b) : pngInfo(b);
  return info ?? { error: `This ${k.toUpperCase()} could not be read. It may be damaged.` };
}

export type StripResult = { bytes: Uint8Array; removedBytes: number; removed: string[]; keptOrientation: number | null } | { error: string };

/** The same image with its metadata removed. With keepOrientation, a rotation tag other than "normal" is rewritten on its own. */
export function strip(b: Uint8Array, keepOrientation: boolean): StripResult {
  const k = detectKind(b);
  if (!k) return { error: 'Only JPEG and PNG files are supported.' };
  return k === 'jpeg' ? jpegStrip(b, keepOrientation) : pngStrip(b, keepOrientation);
}

export const cleanName = (name: string) => name.replace(/(\.[^.]+)?$/, (m) => `-clean${m || ''}`);

/** For the example button: a JPEG with made-up Exif added after the start marker (camera, date, rotation and a GPS point of 0, 0). */
export function withExampleExif(jpeg: Uint8Array): Uint8Array {
  const s = (t: string) => Array.from(t).map((c) => c.charCodeAt(0));
  const make = s('ExampleCam\0');
  const date = s('2024:05:06 07:08:09\0');
  const be16 = (n: number) => [n >> 8, n & 255];
  const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const entry = (tag: number, type: number, count: number, val: number[]) => [...be16(tag), ...be16(type), ...be32(count), ...val];
  const pad4 = (v: number[]) => [...v, ...Array(4 - v.length).fill(0)];
  const ifd0Size = 2 + 4 * 12 + 4;
  const makeAt = 8 + ifd0Size;
  const exifAt = makeAt + make.length;
  const dateAt = exifAt + 18;
  const gpsAt = dateAt + date.length;
  const ratAt = gpsAt + 2 + 4 * 12 + 4;
  const zero = [...be32(0), ...be32(1)];
  const tiffBytes = [
    0x4d, 0x4d, 0, 0x2a, ...be32(8),
    ...be16(4),
    ...entry(0x010f, 2, make.length, be32(makeAt)),
    ...entry(0x0112, 3, 1, pad4(be16(6))),
    ...entry(0x8769, 4, 1, be32(exifAt)),
    ...entry(0x8825, 4, 1, be32(gpsAt)),
    ...be32(0),
    ...make,
    ...be16(1), ...entry(0x9003, 2, date.length, be32(dateAt)), ...be32(0),
    ...date,
    ...be16(4),
    ...entry(1, 2, 2, pad4([0x4e, 0])),
    ...entry(2, 5, 3, be32(ratAt)),
    ...entry(3, 2, 2, pad4([0x45, 0])),
    ...entry(4, 5, 3, be32(ratAt + 24)),
    ...be32(0),
    ...zero, ...zero, ...zero, ...zero, ...zero, ...zero,
  ];
  const payload = [...EXIF_HEAD, ...tiffBytes];
  const seg = [0xff, 0xe1, ...be16(payload.length + 2), ...payload];
  const out = new Uint8Array(jpeg.length + seg.length);
  out.set(jpeg.subarray(0, 2), 0);
  out.set(seg, 2);
  out.set(jpeg.subarray(2), 2 + seg.length);
  return out;
}
