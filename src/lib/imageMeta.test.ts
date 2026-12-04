import { describe, expect, it } from 'vitest';
import { cleanName, crc32, detectKind, inspect, orientationExif, strip } from './imageMeta';

const u = (...a: number[]) => Uint8Array.from(a);
const cat = (...p: Uint8Array[]) => {
  const out = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of p) {
    out.set(x, o);
    o += x.length;
  }
  return out;
};
const text = (s: string) => Uint8Array.from(Array.from(s).map((c) => c.charCodeAt(0)));
const seg = (marker: number, payload: Uint8Array) => cat(u(0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff), payload);

/** Big-endian TIFF with Make, Orientation, an Exif sub-IFD (DateTimeOriginal) and a GPS IFD. */
function tiff(orientation: number, withGps: boolean): Uint8Array {
  const make = text('Acme\0');
  const date = text('2024:05:06 07:08:09\0');
  // layout: header 8, IFD0 at 8 with n entries
  const n0 = withGps ? 4 : 3;
  const ifd0Size = 2 + n0 * 12 + 4;
  const makeAt = 8 + ifd0Size;
  const exifAt = makeAt + make.length;
  const exifSize = 2 + 12 + 4;
  const dateAt = exifAt + exifSize;
  const gpsAt = dateAt + date.length;
  const gpsSize = 2 + 4 * 12 + 4;
  const ratAt = gpsAt + gpsSize;
  const be16 = (n: number) => [n >> 8, n & 255];
  const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const entry = (tag: number, type: number, count: number, val: number[]) => [...be16(tag), ...be16(type), ...be32(count), ...val];
  const pad4 = (v: number[]) => [...v, ...Array(4 - v.length).fill(0)];
  const rat = (n: number, d: number) => be32(n).concat(be32(d));
  const ifd0 = [
    ...be16(n0),
    ...entry(0x010f, 2, make.length, be32(makeAt)),
    ...entry(0x0112, 3, 1, pad4(be16(orientation))),
    ...entry(0x8769, 4, 1, be32(exifAt)),
    ...(withGps ? entry(0x8825, 4, 1, be32(gpsAt)) : []),
    ...be32(0),
  ];
  const exif = [...be16(1), ...entry(0x9003, 2, date.length, be32(dateAt)), ...be32(0)];
  const gps = withGps
    ? [
        ...be16(4),
        ...entry(1, 2, 2, pad4([0x4e, 0])),
        ...entry(2, 5, 3, be32(ratAt)),
        ...entry(3, 2, 2, pad4([0x57, 0])),
        ...entry(4, 5, 3, be32(ratAt + 24)),
        ...be32(0),
      ]
    : [];
  const rats = withGps ? [...rat(40, 1), ...rat(26, 1), ...rat(30, 1), ...rat(74, 1), ...rat(0, 1), ...rat(0, 1)] : [];
  return cat(u(0x4d, 0x4d, 0, 0x2a, ...be32(8)), u(...ifd0), make, u(...exif), date, u(...gps), u(...rats));
}

const SOS = u(0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 1, 2, 3, 4, 5, 0xff, 0xd9);
function jpeg(orientation = 6, gps = true) {
  const app0 = seg(0xe0, text('JFIF\0\x01\x01\0\0\x01\0\x01\0\0'));
  const exif = seg(0xe1, cat(text('Exif\0\0'), tiff(orientation, gps)));
  const xmp = seg(0xe1, text('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>'));
  const com = seg(0xfe, text('hello'));
  const icc = seg(0xe2, text('ICC_PROFILE\0\x01\x01data'));
  return { data: cat(u(0xff, 0xd8), app0, exif, xmp, com, icc, SOS), app0, icc };
}

describe('jpeg', () => {
  it('detects and reads the fields', () => {
    const j = jpeg(6, true).data;
    expect(detectKind(j)).toBe('jpeg');
    const i = inspect(j);
    if ('error' in i) throw new Error(i.error);
    expect(i.orientation).toBe(6);
    expect(i.fields.find((f) => f.label === 'Camera make')?.value).toBe('Acme');
    expect(i.fields.find((f) => f.label === 'Date taken')?.value).toBe('2024:05:06 07:08:09');
    expect(i.gps!.lat).toBeCloseTo(40 + 26 / 60 + 30 / 3600, 6);
    expect(i.gps!.lon).toBeCloseTo(-74, 6);
    expect(i.hasExif && i.hasXmp).toBe(true);
    expect(i.other).toContain('comment');
  });
  it('removes Exif, XMP and comments, keeps everything else byte for byte', () => {
    const { data, app0, icc } = jpeg(1, true);
    const r = strip(data, false);
    if ('error' in r) throw new Error(r.error);
    expect(Array.from(r.bytes)).toEqual(Array.from(cat(u(0xff, 0xd8), app0, icc, SOS)));
    expect(r.removedBytes).toBe(data.length - r.bytes.length);
    expect(r.removed).toEqual(expect.arrayContaining(['Exif', 'XMP', 'comment']));
    const after = inspect(r.bytes);
    if ('error' in after) throw new Error(after.error);
    expect(after.fields).toEqual([]);
    expect(after.gps).toBeNull();
  });
  it('can keep only the orientation', () => {
    const { data } = jpeg(6, true);
    const r = strip(data, true);
    if ('error' in r) throw new Error(r.error);
    expect(r.keptOrientation).toBe(6);
    const after = inspect(r.bytes);
    if ('error' in after) throw new Error(after.error);
    expect(after.orientation).toBe(6);
    expect(after.gps).toBeNull();
    expect(after.fields).toEqual([]);
    expect(r.bytes.length).toBeLessThan(data.length);
  });
  it('does not add an orientation block when the photo is upright', () => {
    const r = strip(jpeg(1, true).data, true);
    if ('error' in r) throw new Error(r.error);
    expect(r.keptOrientation).toBeNull();
  });
  it('rejects damaged files and other formats', () => {
    expect(strip(u(0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1, 2), false)).toHaveProperty('error');
    expect(strip(text('GIF89a....'), false)).toHaveProperty('error');
    expect(inspect(text('hello world'))).toHaveProperty('error');
  });
  it('orientation block is a valid Exif header', () => {
    const e = orientationExif(8);
    expect(e.length).toBe(32);
    expect(e[25]).toBe(8);
  });
});

function png(withText = true) {
  const sig = u(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const chunk = (t: string, d: Uint8Array) => {
    const body = cat(text(t), d);
    const crc = crc32(body);
    return cat(u((d.length >>> 24) & 255, (d.length >>> 16) & 255, (d.length >>> 8) & 255, d.length & 255), body, u((crc >>> 24) & 255, (crc >>> 16) & 255, (crc >>> 8) & 255, crc & 255));
  };
  const ihdr = chunk('IHDR', u(0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0));
  const idat = chunk('IDAT', u(8, 0x1d, 1, 3, 0, 252, 255, 0, 0, 0, 2, 0, 1));
  const iend = chunk('IEND', u());
  const t1 = chunk('tEXt', text('Author\0Someone'));
  const t2 = chunk('tIME', u(7, 232, 5, 6, 7, 8, 9));
  const ex = chunk('eXIf', tiff(3, true));
  return { data: withText ? cat(sig, ihdr, t1, t2, ex, idat, iend) : cat(sig, ihdr, idat, iend), clean: cat(sig, ihdr, idat, iend), sig, ihdr, idat, iend };
}

describe('png', () => {
  it('crc32 matches the IEND constant', () => {
    expect(crc32(text('IEND'))).toBe(0xae426082);
  });
  it('reads and removes text, time and Exif chunks', () => {
    const p = png();
    const i = inspect(p.data);
    if ('error' in i) throw new Error(i.error);
    expect(i.gps!.lon).toBeCloseTo(-74, 6);
    expect(i.other).toEqual(expect.arrayContaining(['text note "Author"', 'last-modified time']));
    const r = strip(p.data, false);
    if ('error' in r) throw new Error(r.error);
    expect(Array.from(r.bytes)).toEqual(Array.from(p.clean));
  });
  it('can keep only the orientation with a valid chunk', () => {
    const p = png();
    const r = strip(p.data, true);
    if ('error' in r) throw new Error(r.error);
    expect(r.keptOrientation).toBe(3);
    const after = inspect(r.bytes);
    if ('error' in after) throw new Error(after.error);
    expect(after.orientation).toBe(3);
    expect(after.gps).toBeNull();
    // the new chunk's CRC is right, so the chunk walk succeeds and ends at IEND
    expect(Array.from(r.bytes.subarray(r.bytes.length - 12))).toEqual(Array.from(p.iend));
  });
  it('a clean file comes back unchanged', () => {
    const p = png(false);
    const r = strip(p.data, true);
    if ('error' in r) throw new Error(r.error);
    expect(Array.from(r.bytes)).toEqual(Array.from(p.data));
    expect(r.removedBytes).toBe(0);
  });
});

describe('cleanName', () => {
  it('adds -clean before the extension', () => {
    expect(cleanName('photo.jpg')).toBe('photo-clean.jpg');
    expect(cleanName('a.b.png')).toBe('a.b-clean.png');
    expect(cleanName('noext')).toBe('noext-clean');
  });
});

import { withExampleExif } from './imageMeta';
describe('example exif', () => {
  it('adds readable metadata that strip removes', () => {
    const base = cat(u(0xff, 0xd8), seg(0xe0, text('JFIF\0\x01\x01\0\0\x01\0\x01\0\0')), SOS);
    const withMeta = withExampleExif(base);
    const i = inspect(withMeta);
    if ('error' in i) throw new Error(i.error);
    expect(i.orientation).toBe(6);
    expect(i.fields.find((f) => f.label === 'Camera make')?.value).toBe('ExampleCam');
    expect(i.gps).toEqual({ lat: 0, lon: 0 });
    const r = strip(withMeta, false);
    if ('error' in r) throw new Error(r.error);
    expect(Array.from(r.bytes)).toEqual(Array.from(base));
  });
});
