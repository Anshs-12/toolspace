import { describe, expect, it } from 'vitest';
import { buildPalette, encodeGif, indexFrame, lzwEncode, type GifFrame } from './gif';

/** The inverse of lzwEncode, written here so the encoder is checked against a decoder rather than itself. */
function lzwDecode(data: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let dict: number[][] = [];
  const reset = () => {
    dict = [];
    for (let i = 0; i < clearCode; i++) dict.push([i]);
    dict.push([]); // clear
    dict.push([]); // eoi
    codeSize = minCodeSize + 1;
  };
  reset();

  const out: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;
  let position = 0;
  let previous: number[] | null = null;

  const readCode = (): number | null => {
    while (bitCount < codeSize) {
      if (position >= data.length) return null;
      bitBuffer |= data[position++]! << bitCount;
      bitCount += 8;
    }
    const code = bitBuffer & ((1 << codeSize) - 1);
    bitBuffer >>= codeSize;
    bitCount -= codeSize;
    return code;
  };

  for (;;) {
    const code = readCode();
    if (code === null || code === eoiCode) break;
    if (code === clearCode) {
      reset();
      previous = null;
      continue;
    }
    let entry: number[];
    if (code < dict.length && dict[code]!.length > 0) entry = dict[code]!;
    else if (previous) entry = [...previous, previous[0]!];
    else throw new Error('bad code');
    out.push(...entry);
    if (previous) {
      dict.push([...previous, entry[0]!]);
      if (dict.length === 1 << codeSize && codeSize < 12) codeSize++;
    }
    previous = entry;
  }
  return Uint8Array.from(out);
}

function solid(width: number, height: number, [r, g, b]: [number, number, number]): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    pixels[i + 3] = 255;
  }
  return pixels;
}

describe('lzw', () => {
  it('round-trips a run of one colour', () => {
    const indexes = new Uint8Array(1000).fill(7);
    expect([...lzwDecode(lzwEncode(indexes))]).toEqual([...indexes]);
  });

  it('round-trips a repeating pattern long enough to grow the code size', () => {
    const indexes = new Uint8Array(5000);
    for (let i = 0; i < indexes.length; i++) indexes[i] = (i * 7 + (i % 13)) & 0xff;
    const decoded = lzwDecode(lzwEncode(indexes));
    expect(decoded.length).toBe(indexes.length);
    expect([...decoded]).toEqual([...indexes]);
  });

  it('round-trips an empty frame', () => {
    expect([...lzwDecode(lzwEncode(new Uint8Array(0)))]).toEqual([]);
  });
});

describe('palette', () => {
  it('keeps a pure colour recognisable after indexing', () => {
    const frame: GifFrame = { pixels: solid(4, 4, [255, 0, 0]) };
    const palette = buildPalette([frame]);
    const indexed = indexFrame(frame.pixels, palette);
    const index = indexed[0]!;
    expect(palette[index * 3]).toBeGreaterThan(240);
    expect(palette[index * 3 + 1]).toBeLessThan(16);
    expect(palette[index * 3 + 2]).toBeLessThan(16);
  });
});

describe('encodeGif', () => {
  it('writes a GIF89a with the screen size, palette, frames and trailer', () => {
    const frames: GifFrame[] = [
      { pixels: solid(3, 2, [255, 0, 0]) },
      { pixels: solid(3, 2, [0, 0, 255]) },
    ];
    const gif = encodeGif(frames, { width: 3, height: 2, delayCs: 20 });
    const text = String.fromCharCode(...gif.subarray(0, 6));
    expect(text).toBe('GIF89a');
    expect(gif[6]).toBe(3);
    expect(gif[7]).toBe(0);
    expect(gif[8]).toBe(2);
    expect(gif[9]).toBe(0);
    // 256-entry global colour table follows the 13-byte screen descriptor
    expect(gif.length).toBeGreaterThan(13 + 768);
    expect(gif[gif.length - 1]).toBe(0x3b);
    // Two image descriptors and two graphic control extensions
    let imageDescriptors = 0;
    let controlExtensions = 0;
    for (let i = 0; i < gif.length - 1; i++) {
      if (gif[i] === 0x2c && i > 800) imageDescriptors++;
      if (gif[i] === 0x21 && gif[i + 1] === 0xf9) controlExtensions++;
    }
    expect(controlExtensions).toBe(2);
    expect(imageDescriptors).toBeGreaterThanOrEqual(2);
    // The NETSCAPE looping block is present by default
    expect(String.fromCharCode(...gif).includes('NETSCAPE2.0')).toBe(true);
  });

  it('refuses an empty frame list', () => {
    expect(() => encodeGif([], { width: 1, height: 1, delayCs: 10 })).toThrow();
  });
});
