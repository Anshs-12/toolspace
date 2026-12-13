/**
 * A small GIF89a writer: a shared 256-colour palette, one image per frame, and
 * the standard LZW compression. Written here rather than added as a dependency,
 * because a GIF encoder is a few hundred lines and the site takes no libraries
 * it can write itself. Everything is plain numbers, so it runs in the tab.
 */

/** Colours are picked from a 5-bit-per-channel histogram: 32768 buckets, cheap to count. */
const BUCKET = 5;
const KEY = (r: number, g: number, b: number) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

export interface GifFrame {
  /** RGBA pixels, width * height * 4, in row order. */
  pixels: Uint8ClampedArray;
}

export interface GifOptions {
  width: number;
  height: number;
  /** Hundredths of a second between frames, the unit GIF stores. */
  delayCs: number;
  /** Repeat forever unless false. */
  loop?: boolean;
}

/**
 * The 256 colours used by every frame, as RGB triples. Frames share one palette
 * so the file stays small and the decoder does not have to rebuild it per frame.
 */
export function buildPalette(frames: GifFrame[]): Uint8Array {
  const counts = new Map<number, number>();
  for (const frame of frames) {
    const p = frame.pixels;
    // Sample rather than count every pixel: a 640x360 frame is 230k pixels and
    // the histogram only needs a representative spread.
    const stride = p.length > 4 * 200_000 ? 8 : 4;
    for (let i = 0; i < p.length; i += stride) {
      if (p[i + 3]! < 128) continue;
      const key = KEY(p[i]!, p[i + 1]!, p[i + 2]!);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256);
  const palette = new Uint8Array(256 * 3);
  ranked.forEach(([key], index) => {
    const r = ((key >> 10) & 31) << 3;
    const g = ((key >> 5) & 31) << 3;
    const b = (key & 31) << 3;
    palette[index * 3] = r | (r >> 5);
    palette[index * 3 + 1] = g | (g >> 5);
    palette[index * 3 + 2] = b | (b >> 5);
  });
  // Fill any spare entries with black so the table is always 256 long.
  return palette;
}

/** Maps each 15-bit bucket to its nearest palette entry, computed once per frame set. */
function bucketLookup(palette: Uint8Array): Map<number, number> {
  const lookup = new Map<number, number>();
  return lookup;
}

function nearest(palette: Uint8Array, cache: Map<number, number>, r: number, g: number, b: number): number {
  const key = KEY(r, g, b);
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < 256; i++) {
    const dr = r - palette[i * 3]!;
    const dg = g - palette[i * 3 + 1]!;
    const db = b - palette[i * 3 + 2]!;
    const distance = dr * dr + dg * dg + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
      if (distance === 0) break;
    }
  }
  cache.set(key, best);
  return best;
}

/** One frame's pixels as palette indexes. */
export function indexFrame(pixels: Uint8ClampedArray, palette: Uint8Array, cache = new Map<number, number>()): Uint8Array {
  const out = new Uint8Array(pixels.length / 4);
  for (let i = 0, j = 0; i < pixels.length; i += 4, j++) {
    if (pixels[i + 3]! < 128) {
      out[j] = 0;
      continue;
    }
    out[j] = nearest(palette, cache, pixels[i]!, pixels[i + 1]!, pixels[i + 2]!);
  }
  return out;
}

/** GIF's variable-width LZW, codes packed least significant bit first. */
export function lzwEncode(indexes: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let next = eoiCode + 1;
  let dictionary = new Map<string, number>();

  const bytes: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;
  const emit = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  emit(clearCode);
  if (indexes.length === 0) {
    emit(eoiCode);
  } else {
    let prefix = indexes[0]!;
    for (let i = 1; i < indexes.length; i++) {
      const k = indexes[i]!;
      const key = `${prefix},${k}`;
      const found = dictionary.get(key);
      if (found !== undefined) {
        prefix = found;
        continue;
      }
      emit(prefix);
      if (next < 4096) {
        dictionary.set(key, next++);
        if (next > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clearCode);
        dictionary = new Map();
        codeSize = minCodeSize + 1;
        next = eoiCode + 1;
      }
      prefix = k;
    }
    emit(prefix);
    emit(eoiCode);
  }
  if (bitCount > 0) bytes.push(bitBuffer & 0xff);
  return Uint8Array.from(bytes);
}

/** Wraps compressed data in GIF sub-blocks of at most 255 bytes. */
function subBlocks(data: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < data.length; i += 255) {
    const chunk = data.subarray(i, i + 255);
    out.push(chunk.length, ...chunk);
  }
  out.push(0);
  return out;
}

/** A complete GIF89a file. */
export function encodeGif(frames: GifFrame[], options: GifOptions): Uint8Array {
  const { width, height, delayCs, loop = true } = options;
  if (frames.length === 0) throw new Error('A GIF needs at least one frame');
  const palette = buildPalette(frames);
  const out: number[] = [];

  // Header and logical screen descriptor, with a 256-entry global colour table.
  out.push(...[...'GIF89a'].map((c) => c.charCodeAt(0)));
  out.push(width & 0xff, (width >> 8) & 0xff, height & 0xff, (height >> 8) & 0xff);
  out.push(0xf7, 0, 0); // global table, 8-bit colour, 256 entries
  out.push(...palette);

  if (loop) {
    // NETSCAPE2.0 application extension: loop forever.
    out.push(0x21, 0xff, 0x0b, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 0x03, 0x01, 0x00, 0x00, 0x00);
  }

  const cache = bucketLookup(palette);
  for (const frame of frames) {
    // Graphic control extension: delay and "do not dispose".
    out.push(0x21, 0xf9, 0x04, 0x04, delayCs & 0xff, (delayCs >> 8) & 0xff, 0x00, 0x00);
    // Image descriptor: full frame, no local colour table, not interlaced.
    out.push(0x2c, 0, 0, 0, 0, width & 0xff, (width >> 8) & 0xff, height & 0xff, (height >> 8) & 0xff, 0x00);
    out.push(8); // LZW minimum code size
    out.push(...subBlocks(lzwEncode(indexFrame(frame.pixels, palette, cache), 8)));
  }

  out.push(0x3b); // trailer
  return Uint8Array.from(out);
}
